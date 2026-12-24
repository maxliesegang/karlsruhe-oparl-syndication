/**
 * Finds the voting tiles in a picture of the council's voting panel.
 *
 * The city publishes roll calls only as screenshots of that panel. The panel has
 * been redesigned several times since 2016, but one thing never changed: every
 * member is a solid tile, yellow for Ja, red for Nein, white for Enthaltung and
 * grey for "did not vote". So this looks for tiles, not for a particular layout.
 */

export interface PanelImage {
  width: number;
  height: number;
  /** RGBA, four bytes per pixel. */
  data: Uint8Array | Uint8ClampedArray;
}

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export type TileVote = 'ja' | 'nein' | 'enthaltung' | 'keine';

export interface VoteTile extends Box {
  vote: TileVote;
}

/** Tile size as a share of the picture, wide enough for every design so far. */
const TILE_WIDTH = { min: 0.045, max: 0.14 };
/** Neighbouring tiles touch in the older designs and are found as one wide box. */
const MAXIMUM_MERGED_WIDTH = 0.55;
const TILE_HEIGHT = { min: 0.035, max: 0.18 };
/** Lettering covers part of a tile, so its fill never reaches the full box. */
const MINIMUM_FILL = 0.55;
/** Tiles of one panel are the same size; labels and total boxes are not. */
const SIZE_TOLERANCE = 0.24;
/** 48 seats; a few tiles may be hidden, but far fewer means it is no panel. */
const MINIMUM_MEMBERS = 40;

export const boxWidth = (box: Box): number => box.x1 - box.x0 + 1;
export const boxHeight = (box: Box): number => box.y1 - box.y0 + 1;
export const centerX = (box: Box): number => (box.x0 + box.x1) / 2;
export const centerY = (box: Box): number => (box.y0 + box.y1) / 2;

function classifyFill(red: number, green: number, blue: number): TileVote | undefined {
  if (red > 200 && green > 190 && blue < 140) return 'ja';
  if (red > 170 && green < 95 && blue < 95) return 'nein';
  const spread = Math.max(red, green, blue) - Math.min(red, green, blue);
  if (spread > 12) return undefined;
  if (red >= 250) return 'enthaltung';
  return red >= 165 && red <= 233 ? 'keine' : undefined;
}

/**
 * A tile reaches into its corners; the round counters of the newer designs do not.
 * One corner may be covered, for example by a mouse pointer.
 */
function hasSquareCorners(box: Box, matches: (pixel: number) => boolean, width: number): boolean {
  const inset = Math.round(boxHeight(box) * 0.1);
  const corners = [box.x0 + inset, box.x1 - inset].flatMap((x) =>
    [box.y0 + inset, box.y1 - inset].map((y) =>
      [-1, 0, 1].some((shift) => matches(y * width + x + shift)),
    ),
  );
  return corners.filter(Boolean).length >= 3;
}

/** Every evenly coloured area whose size could be a tile or a row of touching ones. */
function findFilledBoxes(image: PanelImage): VoteTile[] {
  const { width, height, data } = image;
  const seen = new Uint8Array(width * height);
  const stack = new Int32Array(width * height);
  const boxes: VoteTile[] = [];

  for (let start = 0; start < seen.length; start++) {
    if (seen[start]) continue;
    const vote = classifyFill(data[start * 4], data[start * 4 + 1], data[start * 4 + 2]);
    if (!vote) {
      seen[start] = 1;
      continue;
    }

    const matches = (pixel: number): boolean =>
      classifyFill(data[pixel * 4], data[pixel * 4 + 1], data[pixel * 4 + 2]) === vote;

    let size = 0;
    let top = 0;
    const box: Box = { x0: width, y0: height, x1: 0, y1: 0 };
    stack[top++] = start;
    seen[start] = 1;
    while (top > 0) {
      const pixel = stack[--top];
      const x = pixel % width;
      const y = (pixel - x) / width;
      size++;
      if (x < box.x0) box.x0 = x;
      if (x > box.x1) box.x1 = x;
      if (y < box.y0) box.y0 = y;
      if (y > box.y1) box.y1 = y;
      for (const next of [
        x > 0 ? pixel - 1 : -1,
        x < width - 1 ? pixel + 1 : -1,
        y > 0 ? pixel - width : -1,
        y < height - 1 ? pixel + width : -1,
      ]) {
        if (next < 0 || seen[next] || !matches(next)) continue;
        seen[next] = 1;
        stack[top++] = next;
      }
    }

    const relativeWidth = boxWidth(box) / width;
    const relativeHeight = boxHeight(box) / height;
    if (
      relativeWidth >= TILE_WIDTH.min &&
      relativeWidth <= MAXIMUM_MERGED_WIDTH &&
      relativeHeight >= TILE_HEIGHT.min &&
      relativeHeight <= TILE_HEIGHT.max &&
      size >= MINIMUM_FILL * boxWidth(box) * boxHeight(box) &&
      hasSquareCorners(box, matches, width)
    ) {
      boxes.push({ ...box, vote });
    }
  }
  return boxes;
}

const isClose = (value: number, reference: number): boolean =>
  Math.abs(value - reference) <= Math.max(3, reference * SIZE_TOLERANCE);

function median(values: number[]): number {
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.floor(sorted.length / 2)];
}

function splitMergedTiles(box: VoteTile, tileWidth: number, tileHeight: number): VoteTile[] {
  const count = Math.round(boxWidth(box) / tileWidth);
  if (count < 2 || !isClose(boxHeight(box), tileHeight)) return [];
  if (!isClose(boxWidth(box) / count, tileWidth)) return [];
  const step = boxWidth(box) / count;
  return Array.from({ length: count }, (_, index) => ({
    ...box,
    x0: Math.round(box.x0 + index * step),
    x1: Math.round(box.x0 + (index + 1) * step) - 1,
  }));
}

/**
 * The members' tiles, and the mayor's, which sits alone above them and has its own
 * size in some designs. `undefined` when the picture holds no recognisable panel.
 */
export function findVoteTiles(
  image: PanelImage,
): { members: VoteTile[]; mayor: VoteTile | undefined } | undefined {
  const boxes = findFilledBoxes(image);
  // The size most boxes share is the tile size: a panel has 48 members.
  let members: VoteTile[] = [];
  for (const candidate of boxes) {
    if (boxWidth(candidate) > TILE_WIDTH.max * image.width) continue;
    const alike = boxes.filter(
      (box) =>
        isClose(boxWidth(box), boxWidth(candidate)) &&
        isClose(boxHeight(box), boxHeight(candidate)),
    );
    if (alike.length > members.length) members = alike;
  }
  if (members.length < 10) return undefined;
  const tileWidth = median(members.map(boxWidth));
  const tileHeight = median(members.map(boxHeight));
  const top = Math.min(...members.map((tile) => tile.y0));
  members = members.concat(
    boxes
      .filter((box) => !members.includes(box) && box.y0 >= top - tileHeight / 2)
      .flatMap((box) => splitMergedTiles(box, tileWidth, tileHeight)),
  );
  if (members.length < MINIMUM_MEMBERS) return undefined;

  // Where the mayor's tile has the members' size, it is the topmost and alone in its row.
  const isAloneInRow = (tile: VoteTile): boolean =>
    members.filter((other) => Math.abs(centerY(other) - centerY(tile)) < boxHeight(tile) / 2)
      .length === 1;
  const topmost = members.reduce((first, tile) => (tile.y0 < first.y0 ? tile : first));
  if (isAloneInRow(topmost)) {
    return { members: members.filter((tile) => tile !== topmost), mayor: topmost };
  }
  const mayor = boxes
    .filter(
      (box) =>
        !members.includes(box) &&
        box.y1 < topmost.y0 &&
        centerX(box) > image.width * 0.35 &&
        centerX(box) < image.width * 0.6,
    )
    .sort((left, right) => right.y0 - left.y0)[0];
  return { members, mayor };
}
