import { createRequire } from 'node:module';
import path from 'node:path';
import { createCanvas, ImageData, loadImage } from '@napi-rs/canvas';
import { PDFParse } from 'pdf-parse';
import { createWorker, PSM } from 'tesseract.js';
import { Box, findVoteTiles, PanelImage, TileVote } from '../vote-panel.js';
import { isolateLabel, isolateNumber, locateTotals, toReadableText } from '../vote-panel-image.js';
import {
  assignVoteGroups,
  matchRepeatedVoteGroup,
  PanelWord,
  VoteGroupId,
} from '../vote-panel-labels.js';

/** Votes nobody cast are left out, which halves the published file. */
export type VoteCounts = Partial<Record<TileVote, number>>;

type PrintedTotals = Record<Exclude<TileVote, 'keine'>, number>;

export interface PanelVote {
  /** Everyone who sits on the council, the mayor included. */
  total: VoteCounts;
  mayor: TileVote;
  /** Members by group, without the mayor. Missing when a single label was unreadable. */
  groups?: Partial<Record<VoteGroupId, VoteCounts>>;
}

export type UnreadableReason = 'no-panel' | 'no-printed-totals' | 'totals-differ';

export type PanelReading = { vote: PanelVote } | { unreadable: UnreadableReason };

/** Recognition is most reliable when capital letters are about 30 pixels high. */
const TEXT_IMAGE_WIDTH = 2800;
const NUMBER_IMAGE_HEIGHT = 90;
const LABEL_IMAGE_HEIGHT = 130;
const EXPECTED_MEMBERS = 48;

const packageDirectory = (name: string): string =>
  path.dirname(createRequire(import.meta.url).resolve(`${name}/package.json`));

/** Some panels are embedded as JPEG 2000, which pdf.js decodes with a separate module. */
const PDFJS_WASM_DIRECTORY = `${path.join(packageDirectory('pdfjs-dist'), 'wasm')}/`;

function countVote(counts: VoteCounts, vote: TileVote): void {
  counts[vote] = (counts[vote] ?? 0) + 1;
}

function toPng(image: PanelImage, scale: number): Buffer {
  const source = createCanvas(image.width, image.height);
  source
    .getContext('2d')
    .putImageData(
      new ImageData(new Uint8ClampedArray(image.data), image.width, image.height),
      0,
      0,
    );
  const target = createCanvas(Math.round(image.width * scale), Math.round(image.height * scale));
  const context = target.getContext('2d');
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, target.width, target.height);
  return target.toBuffer('image/png');
}

async function decode(bytes: Uint8Array): Promise<PanelImage> {
  const image = await loadImage(Buffer.from(bytes));
  const canvas = createCanvas(image.width, image.height);
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, image.width, image.height);
}

/** The screenshot a PDF consists of, or `undefined` for a document of another kind. */
async function extractPanelImage(pdf: Uint8Array): Promise<PanelImage | undefined> {
  // pdf.js takes ownership of the buffer it is given, hence the copy.
  const parser = new PDFParse({ data: new Uint8Array(pdf), wasmUrl: PDFJS_WASM_DIRECTORY });
  try {
    const { pages } = await parser.getImage({ imageDataUrl: false, imageBuffer: true });
    if (pages.length !== 1) return undefined;
    const [largest] = pages[0].images.sort(
      (left, right) => right.width * right.height - left.width * left.height,
    );
    return largest ? await decode(largest.data) : undefined;
  } finally {
    await parser.destroy();
  }
}

/** Counterpart to `isolateNumber`, which shows a single digit twice. */
export function parsePrintedNumber(text: string, digitCount: number): number | undefined {
  const digits = text.replace(/\s/g, '');
  if (!/^\d\d$/.test(digits)) return undefined;
  if (digitCount === 2) return Number(digits);
  return digits[0] === digits[1] ? Number(digits[0]) : undefined;
}

/** Reads voting panels. Holds a recognition worker, so it must be closed after use. */
export class VotePanelReader {
  private constructor(private readonly worker: Awaited<ReturnType<typeof createWorker>>) {}

  static async create(): Promise<VotePanelReader> {
    const worker = await createWorker('deu', 1, {
      // The language file comes from npm; without this it would be fetched from a CDN.
      langPath: path.join(packageDirectory('@tesseract.js-data/deu'), '4.0.0_best_int'),
      cacheMethod: 'none',
    });
    return new VotePanelReader(worker);
  }

  async close(): Promise<void> {
    await this.worker.terminate();
  }

  async readPdf(pdf: Uint8Array): Promise<PanelReading> {
    const image = await extractPanelImage(pdf);
    return image ? this.readImage(image) : { unreadable: 'no-panel' };
  }

  async readImage(image: PanelImage): Promise<PanelReading> {
    const tiles = findVoteTiles(image);
    if (!tiles?.mayor || tiles.members.length !== EXPECTED_MEMBERS) {
      return { unreadable: 'no-panel' };
    }
    const { members, mayor } = tiles;

    const words = await this.readWords(toReadableText(image, [...members, mayor]));
    const printed = await this.readTotals(
      image,
      words,
      Math.min(...members.map((tile) => tile.y0)),
    );
    if (!printed) return { unreadable: 'no-printed-totals' };

    const total: VoteCounts = {};
    for (const tile of [...members, mayor]) countVote(total, tile.vote);
    // The panel prints its own count. Only a reading that reproduces it is published.
    if (
      (total.ja ?? 0) !== printed.ja ||
      (total.nein ?? 0) !== printed.nein ||
      (total.enthaltung ?? 0) !== printed.enthaltung
    ) {
      return { unreadable: 'totals-differ' };
    }

    const assigned = assignVoteGroups(members, words);
    for (const [index, group] of assigned.entries()) {
      assigned[index] = group ?? (await this.readLabelStrip(image, members[index]));
    }
    const groups: Partial<Record<VoteGroupId, VoteCounts>> = {};
    members.forEach((tile, index) => {
      const group = assigned[index];
      if (group) countVote((groups[group] ??= {}), tile.vote);
    });
    const isComplete = assigned.every((group) => group !== undefined);
    return { vote: { total, mayor: mayor.vote, ...(isComplete ? { groups } : {}) } };
  }

  private async readWords(image: PanelImage): Promise<PanelWord[]> {
    const scale = TEXT_IMAGE_WIDTH / image.width;
    await this.worker.setParameters({
      tessedit_pageseg_mode: PSM.SPARSE_TEXT,
      tessedit_char_whitelist: '',
    });
    const { data } = await this.worker.recognize(toPng(image, scale), {}, { blocks: true });
    return (data.blocks ?? [])
      .flatMap((block) => block.paragraphs)
      .flatMap((paragraph) => paragraph.lines)
      .flatMap((line) => line.words)
      .map(({ text, bbox }) => ({
        text,
        x0: bbox.x0 / scale,
        y0: bbox.y0 / scale,
        x1: bbox.x1 / scale,
        y1: bbox.y1 / scale,
      }));
  }

  /** Second look at one label: in the 2021 design they are too small to read at page scale. */
  private async readLabelStrip(image: PanelImage, tile: Box): Promise<VoteGroupId | undefined> {
    const strip = isolateLabel(image, tile);
    if (!strip) return undefined;
    await this.worker.setParameters({
      tessedit_pageseg_mode: PSM.SINGLE_LINE,
      tessedit_char_whitelist: '',
    });
    const { data } = await this.worker.recognize(toPng(strip, LABEL_IMAGE_HEIGHT / strip.height));
    return matchRepeatedVoteGroup(data.text.split(/\s+/));
  }

  private async readTotals(
    image: PanelImage,
    words: PanelWord[],
    tilesTop: number,
  ): Promise<PrintedTotals | undefined> {
    const areas = locateTotals(words, tilesTop);
    if (!areas) return undefined;
    const read = async (area: Box): Promise<number | undefined> => {
      const number = isolateNumber(image, area);
      if (!number) return undefined;
      await this.worker.setParameters({
        tessedit_pageseg_mode: PSM.SINGLE_LINE,
        tessedit_char_whitelist: '0123456789',
      });
      const { data } = await this.worker.recognize(
        toPng(number.image, NUMBER_IMAGE_HEIGHT / number.image.height),
      );
      return parsePrintedNumber(data.text, number.digitCount);
    };
    const ja = await read(areas.ja);
    const nein = await read(areas.nein);
    const enthaltung = await read(areas.enthaltung);
    if (ja === undefined || nein === undefined || enthaltung === undefined) return undefined;
    return { ja, nein, enthaltung };
  }
}
