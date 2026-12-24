import { Box, boxHeight, boxWidth, centerX, PanelImage, VoteTile } from './vote-panel.js';
import { PanelWord } from './vote-panel-labels.js';

/** Turns a panel picture into the black-on-white text that recognition needs. */

const luminance = (data: PanelImage['data'], offset: number): number =>
  0.3 * data[offset] + 0.59 * data[offset + 1] + 0.11 * data[offset + 2];

const clampToByte = (value: number): number => Math.max(0, Math.min(255, value));

function setGrey(data: Uint8ClampedArray, offset: number, value: number): void {
  data[offset] = data[offset + 1] = data[offset + 2] = value;
  data[offset + 3] = 255;
}

/** Drops the coloured backgrounds. Red tiles carry white or black text, depending on the design. */
export function toReadableText(image: PanelImage, tiles: readonly VoteTile[]): PanelImage {
  const { width, height, data } = image;
  const output = new Uint8ClampedArray(width * height * 4);
  for (let offset = 0; offset < output.length; offset += 4) {
    setGrey(output, offset, clampToByte((luminance(data, offset) - 40) * 2.6));
  }
  for (const tile of tiles) {
    if (tile.vote !== 'nein') continue;
    const samples: number[] = [];
    for (let y = tile.y0; y <= tile.y1; y += 3) {
      for (let x = tile.x0; x <= tile.x1; x += 3)
        samples.push(luminance(data, (y * width + x) * 4));
    }
    samples.sort((left, right) => left - right);
    const background = samples[samples.length >> 1];
    for (let y = tile.y0; y <= tile.y1; y++) {
      for (let x = tile.x0; x <= tile.x1; x++) {
        const offset = (y * width + x) * 4;
        const contrast = Math.abs(luminance(data, offset) - background) * 2.2;
        setGrey(output, offset, 255 - clampToByte(contrast));
      }
    }
  }
  return { width, height, data: output };
}

export interface TotalAreas {
  ja: Box;
  nein: Box;
  enthaltung: Box;
}

/**
 * Where the three printed totals are, judged by the words JA, NEIN and ENTHALTUNG
 * above them. The words are evenly spaced, so two of them give away the third.
 */
export function locateTotals(
  words: readonly PanelWord[],
  tilesTop: number,
): TotalAreas | undefined {
  const find = (text: string): PanelWord | undefined =>
    words.find((word) => word.text.replace(/[^A-Z]/g, '') === text && word.y1 < tilesTop);
  const abstention = find('ENTHALTUNG');
  const yes = find('JA');
  const no = find('NEIN');
  if (!abstention || (!yes && !no)) return undefined;

  const abstentionX = centerX(abstention);
  const yesX = yes ? centerX(yes) : 2 * centerX(no!) - abstentionX;
  const noX = no ? centerX(no) : (yesX + abstentionX) / 2;
  const letterHeight = boxHeight(yes ?? no!);
  const area = (x: number): Box => ({
    x0: Math.round(x - letterHeight * 1.9),
    x1: Math.round(x + letterHeight * 1.9),
    y0: Math.round(abstention.y1 + letterHeight * 0.8),
    y1: Math.round(abstention.y1 + letterHeight * 7.4),
  });
  return { ja: area(yesX), nein: area(noX), enthaltung: area(abstentionX) };
}

/**
 * Cuts out one printed total. Everything dark that is not a digit, such as the ring
 * around the number or the edge of its box, is larger than a digit or runs off the area.
 *
 * A single digit is drawn twice: text recognition often returns nothing for a lone "0",
 * but reads "00" reliably.
 */
export function isolateNumber(
  image: PanelImage,
  area: Box,
): { image: PanelImage; digitCount: number } | undefined {
  const width = boxWidth(area);
  const height = boxHeight(area);
  if (area.x0 < 0 || area.y0 < 0 || area.x1 >= image.width || area.y1 >= image.height) {
    return undefined;
  }
  // The brightest channel separates black digits from every fill colour, red included.
  const brightness = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = ((area.y0 + y) * image.width + area.x0 + x) * 4;
      brightness[y * width + x] = Math.max(
        image.data[offset],
        image.data[offset + 1],
        image.data[offset + 2],
      );
    }
  }

  const digits: Array<Box & { pixels: number[] }> = [];
  const seen = new Uint8Array(width * height);
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || brightness[start] >= 165) continue;
    const pixels = [start];
    const box: Box = { x0: width, y0: height, x1: 0, y1: 0 };
    seen[start] = 1;
    for (let index = 0; index < pixels.length; index++) {
      const x = pixels[index] % width;
      const y = (pixels[index] - x) / width;
      box.x0 = Math.min(box.x0, x);
      box.x1 = Math.max(box.x1, x);
      box.y0 = Math.min(box.y0, y);
      box.y1 = Math.max(box.y1, y);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const next = (y + dy) * width + x + dx;
          if (x + dx < 0 || x + dx >= width || y + dy < 0 || y + dy >= height) continue;
          if (seen[next] || brightness[next] >= 165) continue;
          seen[next] = 1;
          pixels.push(next);
        }
      }
    }
    const touchesEdge =
      box.x0 === 0 || box.y0 === 0 || box.x1 === width - 1 || box.y1 === height - 1;
    if (touchesEdge || boxHeight(box) > height * 0.45 || boxHeight(box) < height * 0.1) continue;
    if (boxWidth(box) > width * 0.5) continue;
    digits.push({ ...box, pixels });
  }
  if (digits.length === 0 || digits.length > 2) return undefined;

  digits.sort((left, right) => left.x0 - right.x0);
  const shown = digits.length === 1 ? [digits[0], digits[0]] : digits;
  const margin = 8;
  const gap = 4;
  const y0 = Math.min(...digits.map((digit) => digit.y0));
  const outputWidth = shown.reduce((sum, digit) => sum + boxWidth(digit), gap) + 2 * margin;
  const outputHeight = Math.max(...digits.map((digit) => digit.y1)) - y0 + 1 + 2 * margin;
  const output = new Uint8ClampedArray(outputWidth * outputHeight * 4).fill(255);
  let left = margin;
  for (const digit of shown) {
    for (const pixel of digit.pixels) {
      const x = (pixel % width) - digit.x0 + left;
      const y = Math.floor(pixel / width) - y0 + margin;
      setGrey(output, (y * outputWidth + x) * 4, brightness[pixel]);
    }
    left += boxWidth(digit) + gap;
  }
  return {
    image: { width: outputWidth, height: outputHeight, data: output },
    digitCount: digits.length,
  };
}

const COPIES = 3;

/**
 * Cuts out the grey strip with the group's name beneath a tile. In the 2021 design
 * the letters are only a few pixels high and get lost when the whole panel is read.
 * The name is drawn three times in a row: recognition often misses a lone short word.
 */
export function isolateLabel(image: PanelImage, tile: Box): PanelImage | undefined {
  const { width, data } = image;
  const x0 = tile.x0 + 2;
  const x1 = tile.x1 - 2;
  const isStripRow = (y: number): boolean => {
    const mean = [0, 0, 0];
    const samples = Math.max(2, Math.round((x1 - x0) * 0.04));
    for (let x = x0 + 1; x <= x0 + samples; x++) {
      for (let channel = 0; channel < 3; channel++) {
        mean[channel] += data[(y * width + x) * 4 + channel] / samples;
      }
    }
    const brightest = Math.max(...mean);
    return brightest > 130 && brightest < 240 && brightest - Math.min(...mean) < 40;
  };

  const last = Math.min(image.height - 1, Math.round(tile.y1 + boxHeight(tile) * 0.55));
  let strip: { y0: number; y1: number } | undefined;
  let start: number | undefined;
  for (let y = tile.y1 + 1; y <= last + 1; y++) {
    if (y <= last && isStripRow(y)) {
      start ??= y;
      continue;
    }
    if (start !== undefined && (!strip || y - start > strip.y1 - strip.y0 + 1)) {
      strip = { y0: start, y1: y - 1 };
    }
    start = undefined;
  }
  if (!strip || strip.y1 - strip.y0 < 6) return undefined;

  const values: number[] = [];
  for (let y = strip.y0; y <= strip.y1; y++) {
    for (let x = x0; x <= x1; x++) values.push(luminance(data, (y * width + x) * 4));
  }
  const sorted = [...values].sort((left, right) => left - right);
  const fill = sorted[sorted.length >> 1];
  const ink = sorted[Math.floor(sorted.length * 0.01)];
  if (fill - ink < 30) return undefined;

  const labelWidth = x1 - x0 + 1;
  // Slightly below the fill counts as background: it is picture compression noise.
  const grey = values.map((value) => clampToByte(((value - ink) / (fill * 0.95 - ink)) * 255));
  const isInked = (x: number): boolean => {
    for (let index = x; index < grey.length; index += labelWidth)
      if (grey[index] < 140) return true;
    return false;
  };
  let first = 0;
  let end = labelWidth - 1;
  while (first < end && !isInked(first)) first++;
  while (end > first && !isInked(end)) end--;

  const labelHeight = strip.y1 - strip.y0 + 1;
  const textWidth = end - first + 1;
  const margin = 6;
  const outputWidth = COPIES * (textWidth + labelHeight) + 2 * margin;
  const outputHeight = labelHeight + 2 * margin;
  const output = new Uint8ClampedArray(outputWidth * outputHeight * 4).fill(255);
  for (let copy = 0; copy < COPIES; copy++) {
    const left = margin + copy * (textWidth + labelHeight);
    for (let y = 0; y < labelHeight; y++) {
      for (let x = 0; x < textWidth; x++) {
        const offset = ((y + margin) * outputWidth + left + x) * 4;
        setGrey(output, offset, grey[y * labelWidth + first + x]);
      }
    }
  }
  return { width: outputWidth, height: outputHeight, data: output };
}
