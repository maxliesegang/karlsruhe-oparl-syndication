/** Compare the frozen review snapshot and today's output on exactly the same labelled rows.
 * A label can describe a set of addresses. Count it once if any member is published.
 * Unlabelled rows and newly discovered places cannot contribute to either metric.
 */
export function evaluateLocationReview(text: string, papers: Record<string, { place: string }[]>) {
  let paper = '';
  let affected = 0;
  let labelled = 0;
  let listedMissing = 0;
  const historical = { published: 0, correct: 0 };
  const current = { published: 0, correct: 0 };
  const changes: { paper: string; places: string[]; label: string; published: boolean }[] = [];
  for (const line of text.split('\n')) {
    if (line.startsWith('## ')) paper = line.split(/\s+/)[1];
    if (line.startsWith('Fehlend:'))
      listedMissing += line
        .slice(8)
        .split(';')
        .filter((s) => s.trim()).length;
    const cells = line.split(/(?<!\\)\|/).map((s) => s.trim());
    if (!cells[1]?.startsWith('`') || !/^[acn]$/.test(cells[7])) continue;
    if (!paper || !['ja', 'nein'].includes(cells[5]))
      throw new Error('Invalid review row: ' + line);
    const places = cells[1].slice(1, -1).split(/,\s*/);
    const label = cells[7];
    labelled++;
    if (label === 'a') affected++;
    const before = cells[5] === 'ja';
    const published = papers[paper]?.some((entry) => places.includes(entry.place)) ?? false;
    if (before !== published) changes.push({ paper, places, label, published });
    for (const result of [before && historical, published && current]) {
      if (!result) continue;
      result.published++;
      if (label === 'a') result.correct++;
    }
  }
  const ratio = (a: number, b: number) => (b ? Math.round((1000 * a) / b) / 1000 : null);
  const metrics = (result: typeof current) => ({
    ...result,
    publishedPrecision: ratio(result.correct, result.published),
    candidateRecall: ratio(result.correct, affected),
  });
  return {
    labelled,
    affected,
    listedMissing,
    historical: metrics(historical),
    current: metrics(current),
    changes,
  };
}
