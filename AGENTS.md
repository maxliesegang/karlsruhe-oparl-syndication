# Agent guide

TypeScript pipeline that fetches Karlsruhe's OParl data, enriches it and writes feeds and data files to `docs/`, which GitHub Pages serves. The separate `karlsruhe-oparl-viewer` repository reads those files.

Read the matching file before changing one of these areas. They record measurements and rejected alternatives, so you do not have to repeat them.

| Area | File |
| --- | --- |
| Published formats | [documentation/data-files.md](documentation/data-files.md) |
| Environment variables, workflow secrets | [documentation/configuration.md](documentation/configuration.md) |
| Summaries, previews, models, quota, scheduling | [documentation/llm.md](documentation/llm.md) |
| Stadtteile, factions, relations, similarity, votes | [documentation/enrichment.md](documentation/enrichment.md) |
| Places and map data | [documentation/locations.md](documentation/locations.md) |
| Digest spike (parked) | [src/spike/README.md](src/spike/README.md) |

## Commands

```sh
npm ci
npm run typecheck && npm run lint && npm test && npm run build && npm run smoke  # before every PR
npm run generate -- --skip-fetch --no-summaries  # rebuild docs/ offline and free of charge
npm run validate:feed                            # after every generate
npm run serve                                    # http://localhost:8080
```

- Check changes with `--skip-fetch --no-summaries`. On an unchanged archive this reproduces `docs/` byte for byte, except `completedAt` in `generation-manifest.json`. Any other diff comes from your change.
- `npm run generate:no-summaries` also fetches from OParl. Plain `npm run generate` additionally spends model quota if `.env` has a key.
- `npm run summarize -- --paper <id or reference> [--model <model>]` regenerates one summary. It spends quota and ignores the run limits.
- `npm run models` lists the models the endpoint serves.
- `npm run audit:districts`, `audit:locations`, `audit:similarity` and `compare:similarity` measure detection quality offline. Run the matching one before and after changing a rule.
- `npm run locations:gazetteer` and `npm run districts:boundaries` refresh OpenStreetMap data over the network. `generate` never runs them.

## Pipeline

[`feed-generation-service.ts`](src/services/feed-generation-service.ts) runs these steps:

1. Load the stores from `docs/`.
2. Fetch organizations in full, meetings and papers since the last change minus one day, everything every 7 days. A failed step is logged and the run continues.
3. Extract PDF text: current and previous two calendar years first, then older files, newest first.
4. Build the Stadtteil, submitter, relation, similarity and vote indexes.
5. Run the model work: summaries, meeting previews, location judgments.
6. Write the place index, feeds, landing page, stores and manifest.

`daily_generation.yml` does this every four hours and is the only workflow that writes to `main`. It then tells the viewer to rebuild.

## Rules

### Generated output

- Do not edit `docs/` by hand. Change the code and regenerate. `docs/index.html` comes from `src/landing-page.ts`.
- Output must be deterministic, so that unchanged data causes no git diff. No run timestamps, no machine time zone: use `DISPLAY_TIME_ZONE` for display and UTC methods for date arithmetic. Serialize with `canonicalStringify`.
- List every new published file in `DATA_ARTIFACTS` (`src/landing-page.ts`) and in the manifest. Do not link directories there, because Pages has no directory listings.
- Pass an index on in memory after building it. Reading it back or building it twice lets the file and the feeds disagree.
- Keep every file well under GitHub's 100 MB limit. Large collections get one file per record.

### Archive

- The archive only grows. Records disappear from the API, for example when they become members-only, and must stay. Only an OParl `deleted: true` removes one.
- Never delete `docs/papers` or `docs/meetings` to force a refetch: records the API no longer returns would be lost. Use `npm run generate -- --clear-cache`, which ignores the sync cursors and keeps the archive.
- Key by `recordBasename(id)`, never by `paper.reference`, which is not unique.
- `<id>.json` under `file-contents/` holds metadata only. The text is in `<id>.txt`.
- Papers must load before file contents, because they register their attachments there (`src/store/index.ts`).

### Published formats

- Each index has a `*-contract.ts` file with its Zod model, from which types and JSON Schema are generated. An `assert…` function checks every write.
- Bump `version` only for incompatible changes, and teach the viewer first: it rejects or ignores unknown versions. Changed detection rules have their own version constant.
- Summary records have no version. Only add optional fields.
- Faction ids and category schemes are public. Never rename or reuse them.
- An Atom entry's id is the agenda item's OParl id. Changing it marks everything as unread for subscribers.

### OParl

- Use `web2.karlsruhe.de/ris/oparl/` and keep URLs exactly as returned. `web1` returns broken links.
- Stored ids contain the host, so changing it means migrating the archive. `src/migrate-oparl-host.ts` is the example.
- Send API requests through `requestQueue`, which spaces them out. Build other HTTP clients with `createRetryingHttpClient`. PDF downloads use their own client on purpose.
- Attachments are in `auxiliaryFile`. Karlsruhe never fills `mainFile` or `relatedPaper`.

### Feed validation

`npm run validate:feed` rejects missing, malformed or empty feeds and any that lost more than 10% of their entries. It scans for control characters itself, because `fast-xml-parser` accepts characters that XML forbids.

## Code conventions

- Files are kebab-case and named after their main export. `-service` marks a pipeline step. There are no `utils` modules.
- Constants for file names end in `_FILE_NAME`, for directories in `_DIRECTORY`.
- `build*` returns a value from memory, `write*` persists, `update*` reconciles with the archive and may write, `find*` searches, `list*` returns a full registry, `create*Resolver` returns a lookup function, `assert*` throws.
- Spell words out: `maximumItemCount`, not `maxItems`. Common abbreviations such as `Id`, `Url` and `Ms` are fine.
- Reuse `recordBasename` and `recordFileName` (`src/docs-files.ts`), `ReferenceIndex` (`src/store/reference-index.ts`), `escapeHtml` and `safeHttpUrl` (`src/html.ts`) and `EPOCH_FALLBACK_DATE` (`src/constants.ts`).
- `@napi-rs/canvas` and `pdfjs-dist` must stay on the versions `pdf-parse` depends on.
- Add regression tests in `tests/` before changing the pipeline or the stores.
