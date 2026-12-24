import { describe, expect, it } from 'vitest';

import { findVoteTiles, PanelImage, TileVote } from '../src/vote-panel.js';
import {
  assignVoteGroups,
  matchRepeatedVoteGroup,
  matchVoteGroup,
  PanelWord,
} from '../src/vote-panel-labels.js';
import { isolateNumber, locateTotals } from '../src/vote-panel-image.js';

const FILL: Record<TileVote, [number, number, number]> = {
  ja: [255, 255, 0],
  nein: [255, 0, 0],
  enthaltung: [255, 255, 255],
  keine: [224, 224, 224],
};

function createImage(width: number, height: number, color: [number, number, number]): PanelImage {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let offset = 0; offset < data.length; offset += 4) data.set([...color, 255], offset);
  return { width, height, data };
}

function fillBox(
  image: PanelImage,
  [x0, y0, width, height]: [number, number, number, number],
  color: [number, number, number],
): void {
  for (let y = y0; y < y0 + height; y++) {
    for (let x = x0; x < x0 + width; x++) image.data.set(color, (y * image.width + x) * 4);
  }
}

/** Twelve columns, four rows, and the mayor's tile centred above them. */
function drawPanel(votes: TileVote[], mayor: TileVote, gap = 6): PanelImage {
  const image = createImage(1300, 700, [140, 205, 235]);
  fillBox(image, [580, 140, 110, 60], FILL[mayor]);
  votes.forEach((vote, index) => {
    const column = index % 12;
    const row = Math.floor(index / 12);
    fillBox(image, [20 + column * (94 + gap), 250 + row * 100, 94, 60], FILL[vote]);
  });
  return image;
}

const count = (tiles: Array<{ vote: TileVote }>, vote: TileVote): number =>
  tiles.filter((tile) => tile.vote === vote).length;

describe('findVoteTiles', () => {
  const votes = Array.from({ length: 48 }, (_, index): TileVote => {
    if (index < 30) return 'ja';
    if (index < 41) return 'nein';
    return index < 43 ? 'enthaltung' : 'keine';
  });

  it('counts every colour and keeps the mayor apart', () => {
    const found = findVoteTiles(drawPanel(votes, 'nein'));
    expect(found?.members).toHaveLength(48);
    expect(found?.mayor?.vote).toBe('nein');
    expect(count(found!.members, 'ja')).toBe(30);
    expect(count(found!.members, 'nein')).toBe(11);
    expect(count(found!.members, 'enthaltung')).toBe(2);
    expect(count(found!.members, 'keine')).toBe(5);
  });

  it('separates tiles that touch each other', () => {
    const image = drawPanel(votes, 'ja');
    // Closes the gap between the third and fourth tile of the first row.
    fillBox(image, [314, 250, 6, 60], FILL.ja);
    expect(findVoteTiles(image)?.members).toHaveLength(48);
  });

  it('finds nothing in a picture that is no panel', () => {
    expect(findVoteTiles(createImage(800, 600, [255, 255, 255]))).toBeUndefined();
    expect(findVoteTiles(drawPanel(votes.slice(0, 20), 'ja'))).toBeUndefined();
  });
});

describe('matchVoteGroup', () => {
  it.each([
    ['GRÜNE', 'gruene'],
    ['SRÜNE', 'gruene'],
    ['FW|FÜR', 'fw-fuer'],
    ['FWIFÜR', 'fw-fuer'],
    ['FDP | FW', 'fdp-fw'],
    ['Für KA', 'fuer'],
    ['KAL/ Die PARTEI', 'kal-die-partei'],
    ['Die PARTEI', 'die-partei'],
    ['DIE LINKE.', 'die-linke'],
    ['pl!', 'parteilos'],
  ])('reads %s', (text, id) => expect(matchVoteGroup(text)).toBe(id));

  it('does not guess short names', () => {
    expect(matchVoteGroup('CU')).toBeUndefined();
    expect(matchVoteGroup('FDB')).toBeUndefined();
    expect(matchVoteGroup('Melchien')).toBeUndefined();
  });

  it('needs two agreeing copies of a repeated label', () => {
    expect(matchRepeatedVoteGroup(['CU', 'CDU', 'CDU'])).toBe('cdu');
    expect(matchRepeatedVoteGroup(['KAL/Die', 'PARTEI', 'KAL/Die', 'PARTEI!'])).toBe(
      'kal-die-partei',
    );
    expect(matchRepeatedVoteGroup(['CDU', 'SPD', 'CDU'])).toBeUndefined();
    expect(matchRepeatedVoteGroup(['', 'CDU'])).toBeUndefined();
  });
});

describe('assignVoteGroups', () => {
  const word = (text: string, x: number, y: number): PanelWord => ({
    text,
    x0: x - 20,
    x1: x + 20,
    y0: y - 8,
    y1: y + 8,
  });
  const tile = (x: number, y: number) => ({
    x0: x - 40,
    x1: x + 40,
    y0: y - 30,
    y1: y + 30,
    vote: 'ja' as const,
  });

  it('reads labels inside and beneath the tiles', () => {
    const tiles = [tile(100, 300), tile(200, 300), tile(300, 300)];
    const words = [word('SPD', 100, 318), word('CDU', 200, 342)];
    expect(assignVoteGroups(tiles, words)).toEqual(['spd', 'cdu', undefined]);
  });

  it('uses column headings, with a heading further down taking over', () => {
    // GRÜNE stands above two columns; Die PARTEI starts below the Volt members.
    const headings = [
      word('GRÜNE', 150, 240),
      word('CDU', 300, 240),
      word('SPD', 400, 240),
      word('KAL', 500, 240),
      word('VOLT', 600, 240),
      word('Partei', 600, 400),
      word('Die', 558, 400),
    ];
    const tiles = [
      tile(100, 300),
      tile(200, 300),
      tile(300, 300),
      tile(400, 300),
      tile(500, 300),
      tile(600, 300),
      tile(600, 460),
    ];
    expect(assignVoteGroups(tiles, headings)).toEqual([
      'gruene',
      'gruene',
      'cdu',
      'spd',
      'kal',
      'volt',
      'die-partei',
    ]);
  });
});

describe('printed totals', () => {
  const heading = (text: string, x: number): PanelWord => ({
    text,
    x0: x - 30,
    x1: x + 30,
    y0: 50,
    y1: 69,
  });

  it('derives an unread heading from the other two', () => {
    const areas = locateTotals([heading('JA', 400), heading('ENTHALTUNG', 800)], 300);
    expect(areas && (areas.nein.x0 + areas.nein.x1) / 2).toBe(600);
    expect(locateTotals([heading('ENTHALTUNG', 800)], 300)).toBeUndefined();
  });

  it('cuts out the digit and leaves the frame behind', () => {
    const image = createImage(200, 200, [255, 0, 0]);
    fillBox(image, [40, 40, 120, 3], [0, 0, 0]);
    fillBox(image, [90, 80, 14, 30], [0, 0, 0]);
    const number = isolateNumber(image, { x0: 50, y0: 40, x1: 149, y1: 159 });
    expect(number?.digitCount).toBe(1);
    // One digit, drawn twice: 2 x 14 px plus the gap and both margins.
    expect(number?.image.width).toBe(2 * 14 + 4 + 16);
  });
});
