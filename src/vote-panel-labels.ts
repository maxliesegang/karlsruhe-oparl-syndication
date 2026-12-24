import { Box, boxHeight, boxWidth, centerX, centerY, VoteTile } from './vote-panel.js';

/** A word the text recognition found, in the coordinates of the panel picture. */
export interface PanelWord extends Box {
  text: string;
}

interface VoteGroupDefinition {
  /** Stable, and equal to the faction id of `paper-submitters.ts` for a single party. */
  readonly id: string;
  readonly name: string;
  /** Spellings on the panel, reduced to capital letters (see `reduceToLetters`). */
  readonly spellings: readonly string[];
}

/**
 * The groups as the panel names them. Joint groups such as "FW|FÜR" are groups of
 * their own: the panel does not say which member belongs to which of the two parties.
 */
const VOTE_GROUPS = [
  { id: 'gruene', name: 'GRÜNE', spellings: ['GRUNE'] },
  { id: 'cdu', name: 'CDU', spellings: ['CDU'] },
  { id: 'spd', name: 'SPD', spellings: ['SPD'] },
  { id: 'afd', name: 'AfD', spellings: ['AFD'] },
  { id: 'fdp', name: 'FDP', spellings: ['FDP'] },
  { id: 'fdp-fw', name: 'FDP/FW', spellings: ['FDPFW', 'FDPIFW', 'FDPLFW'] },
  { id: 'fw', name: 'FW', spellings: ['FW'] },
  { id: 'fw-fuer', name: 'FW/FÜR', spellings: ['FWFUR', 'FWIFUR', 'FWLFUR'] },
  { id: 'fuer', name: 'FÜR', spellings: ['FUR', 'FURKA', 'FURKARLSRUHE'] },
  { id: 'kal', name: 'KAL', spellings: ['KAL'] },
  {
    id: 'kal-die-partei',
    name: 'KAL/Die PARTEI',
    // The last one is cut off at the picture's edge in some panels.
    spellings: ['KALDIEPARTEI', 'KALIDIEPARTEI', 'KALLDIEPARTEI', 'KALDIEPAR'],
  },
  { id: 'die-partei', name: 'Die PARTEI', spellings: ['DIEPARTEI'] },
  { id: 'die-linke', name: 'Die Linke', spellings: ['DIELINKE', 'LINKE'] },
  { id: 'volt', name: 'Volt', spellings: ['VOLT'] },
  { id: 'kult', name: 'KULT', spellings: ['KULT'] },
  { id: 'gfk', name: 'GfK', spellings: ['GFK'] },
  { id: 'parteilos', name: 'parteilos', spellings: ['PARTEILOS', 'PL', 'PLI', 'PLL'] },
] as const satisfies readonly VoteGroupDefinition[];

export type VoteGroupId = (typeof VOTE_GROUPS)[number]['id'];

export function listVoteGroups(): Array<{ id: VoteGroupId; name: string }> {
  return VOTE_GROUPS.map(({ id, name }) => ({ id, name }));
}

function reduceToLetters(text: string): string {
  return text
    .normalize('NFD')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
}

function editDistance(left: string, right: string): number {
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row++) {
    const current = [row];
    for (let column = 1; column <= right.length; column++) {
      current.push(
        Math.min(
          previous[column] + 1,
          current[column - 1] + 1,
          previous[column - 1] + (left[row - 1] === right[column - 1] ? 0 : 1),
        ),
      );
    }
    previous = current;
  }
  return previous[right.length];
}

/** Short names must match exactly: one wrong letter turns "FW" into another group. */
function toleratedErrors(spelling: string): number {
  if (spelling.length >= 10) return 2;
  return spelling.length >= 5 ? 1 : 0;
}

export function matchVoteGroup(text: string): VoteGroupId | undefined {
  const letters = reduceToLetters(text);
  if (letters.length < 2) return undefined;
  let best: { id: VoteGroupId; distance: number } | undefined;
  for (const group of VOTE_GROUPS) {
    for (const spelling of group.spellings) {
      const distance = editDistance(letters, spelling);
      if (distance > toleratedErrors(spelling)) continue;
      if (!best || distance < best.distance) best = { id: group.id, distance };
    }
  }
  return best?.id;
}

/**
 * The group in a text that shows the same label several times over. Two copies must
 * agree, and none may contradict them.
 */
export function matchRepeatedVoteGroup(words: readonly string[]): VoteGroupId | undefined {
  const found: VoteGroupId[] = [];
  let index = 0;
  while (index < words.length) {
    // Longest first, so that "Die PARTEI" after "KAL/" is not taken for a label of its own.
    const length = [3, 2, 1].find(
      (count) =>
        index + count <= words.length && matchVoteGroup(words.slice(index, index + count).join('')),
    );
    if (length) found.push(matchVoteGroup(words.slice(index, index + length).join(''))!);
    index += length ?? 1;
  }
  return found.length >= 2 && new Set(found).size === 1 ? found[0] : undefined;
}

const isInside = (word: Box, box: Box): boolean =>
  centerX(word) >= box.x0 &&
  centerX(word) <= box.x1 &&
  centerY(word) >= box.y0 &&
  centerY(word) <= box.y1;

/** Joins words into reading order, so that a two-line "KAL/ Die PARTEI" is one label. */
function readWords(words: PanelWord[]): string {
  const lineHeight = Math.max(...words.map(boxHeight));
  return [...words]
    .sort((left, right) =>
      Math.abs(centerY(left) - centerY(right)) > lineHeight / 2
        ? centerY(left) - centerY(right)
        : left.x0 - right.x0,
    )
    .map((word) => word.text)
    .join(' ');
}

function matchWithin(words: PanelWord[], area: Box): VoteGroupId | undefined {
  const inside = words.filter((word) => isInside(word, area));
  return inside.length > 0 ? matchVoteGroup(readWords(inside)) : undefined;
}

/** Where a tile's own label is printed: in its lower half, or in a strip beneath it. */
export function labelAreas(tile: Box): { inside: Box; beneath: Box } {
  const height = boxHeight(tile);
  return {
    inside: { ...tile, y0: Math.round(tile.y0 + height * 0.5) },
    beneath: { ...tile, y0: tile.y1 + 1, y1: Math.round(tile.y1 + height * 0.42) },
  };
}

interface Header extends Box {
  group: VoteGroupId;
}

/** Column headings, which since 2023 replace the label on every single tile. */
function findHeaders(words: PanelWord[], tiles: VoteTile[]): Header[] {
  const outside = words
    .filter((word) => !tiles.some((tile) => isInside(word, tile)))
    .sort((left, right) => left.x0 - right.x0);
  const phrases: PanelWord[] = [];
  for (const word of outside) {
    const phrase = phrases.find(
      (candidate) =>
        Math.abs(centerY(candidate) - centerY(word)) < boxHeight(word) / 2 &&
        word.x0 - candidate.x1 < boxHeight(word) * 1.2,
    );
    if (!phrase) {
      phrases.push({ ...word });
      continue;
    }
    phrase.text += ` ${word.text}`;
    phrase.x1 = Math.max(phrase.x1, word.x1);
    phrase.y0 = Math.min(phrase.y0, word.y0);
    phrase.y1 = Math.max(phrase.y1, word.y1);
  }
  return phrases.flatMap(({ text, ...box }) => {
    const group = matchVoteGroup(text);
    return group ? [{ ...box, group }] : [];
  });
}

/**
 * The group of every tile, in the order of `tiles`; `undefined` where it could not be
 * read. A caller must not guess those from their neighbours: seating changes.
 */
export function assignVoteGroups(
  tiles: VoteTile[],
  words: PanelWord[],
): Array<VoteGroupId | undefined> {
  const firstRowTop = Math.min(...tiles.map((tile) => tile.y0));
  const headers = findHeaders(words, tiles);
  const tileHeight = boxHeight(tiles[0]);
  const topHeaders = headers.filter(
    (header) => header.y1 < firstRowTop && header.y0 > firstRowTop - tileHeight,
  );

  if (topHeaders.length < 5) {
    return tiles.map((tile) => {
      const areas = labelAreas(tile);
      return matchWithin(words, areas.inside) ?? matchWithin(words, areas.beneath);
    });
  }

  return tiles.map((tile) => {
    const distance = (header: Header): number => Math.abs(centerX(header) - centerX(tile));
    // Small groups get a heading of their own further down in a column.
    const ownHeading = headers
      .filter(
        (header) =>
          header.y0 > firstRowTop && header.y1 < tile.y0 && distance(header) < boxWidth(tile) / 2,
      )
      .sort((left, right) => right.y0 - left.y0)[0];
    if (ownHeading) return ownHeading.group;
    const nearest = topHeaders.reduce((best, header) =>
      distance(header) < distance(best) ? header : best,
    );
    // A heading spans at most two columns, so its centre is never further away.
    return distance(nearest) < boxWidth(tile) * 0.8 ? nearest.group : undefined;
  });
}
