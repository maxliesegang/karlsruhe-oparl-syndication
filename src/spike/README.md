# Spike: monthly digests

Parked. `npm run generate` does not use it.

The spike composes digests from existing summaries, agendas and `paper-stadtteile.json`. Its meeting previews have since moved into the pipeline ([`meeting-digest-service.ts`](../services/meeting-digest-service.ts)). What remains open are monthly digests per Stadtteil with a shared citywide section.

```sh
npm run spike:digests -- --dry-run                       # show the selection, no model calls
npm run spike:digests -- --kind=districts --month=2026-03
```

Output goes to `spike-output/`, which git ignores. [`run-digests.ts`](run-digests.ts) documents all flags.

This directory also holds the audit scripts for Stadtteile, similarity and places. Their labelled samples are in `fixtures/`; see [enrichment.md](../../documentation/enrichment.md) and [locations.md](../../documentation/locations.md).

## Findings

- Keep the citywide and local sections in separate model calls. When they were mixed, the model assigned citywide topics to a Stadtteil.
- The citywide section needs one call per month. In July 2026, 10 calls produced 29 digests, because Stadtteile without local papers need none.
- Prompts that select items need a minimum number. Without one, 34 papers produced a single highlight.
- Ban counting in words as well as digits. "Zwei Vorlagen" slips past the number check.
- `mimo-v2.5-pro` took 7 to 11 s per Stadtteil and 45 s for the largest input (2026-09-14).

## Open before use

1. `overview` announces topics that no highlight covers. Consider removing the field.
2. Nothing reads the computed `digestSourceHash`, so every run regenerates everything.
3. A response without `highlights` fails the digest. The meeting previews already retry this case.
4. `buildMeetingDigestTarget` does not count agenda items without a number as uncovered.
5. `MAX_OUTPUT_TOKENS` is 1,600. In the pipeline, limits this low produced empty responses.
6. Papers with five or more Stadtteile go to the citywide section, which hides real local effects.
