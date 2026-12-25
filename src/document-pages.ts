/** pdf-parse appends `-- N of M --` on its own line after each page's text. */
export const PAGE_MARKER = /^-- (\d+) of (\d+) --$/gm;

/**
 * The page holding `offset`. pdf-parse closes each page with its own marker, so
 * the first marker after the offset names the page; text after the last marker
 * is on the last page. Reading the number rather than counting markers keeps a
 * text with a missing marker from shifting every later page.
 */
export function findPage(text: string, offset: number): number | undefined {
  let lastPage: number | undefined;
  for (const marker of text.matchAll(PAGE_MARKER)) {
    if (marker.index! >= offset) return Number(marker[1]);
    lastPage = Number(marker[2]);
  }
  return lastPage;
}
