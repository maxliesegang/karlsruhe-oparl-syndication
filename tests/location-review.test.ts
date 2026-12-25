import { expect, it } from 'vitest';
import { evaluateLocationReview } from '../src/spike/location-review.js';

it('scores current IDs within each paper, independently of saved publication flags', () => {
  const result = evaluateLocationReview(
    [
      '## 1 — A',
      '| `street/1, street/2` | Ort | primary | context | nein | a \\| b | a |',
      '## 2 — B',
      '| `street/2` | Ort | primary | affected | ja | b | c |',
      '| `street/3` | Ort | primary | affected | ja | b | |',
      'Fehlend: x; y',
    ].join('\n'),
    { '1': [{ place: 'street/2' }] },
  );
  expect(result).toMatchObject({
    labelled: 2,
    affected: 1,
    listedMissing: 2,
    historical: { publishedPrecision: 0, candidateRecall: 0 },
    current: { publishedPrecision: 1, candidateRecall: 1 },
  });
  expect(result.changes).toHaveLength(2);
});
