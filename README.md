# Karlsruhe OParl Syndication

Generates and publishes Atom feeds of Karlsruhe city council agenda items from the official [OParl](https://oparl.org) API. Feeds are hosted via GitHub Pages.

## Live Feeds

| Feed                          | URL                                                                                                                           |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Latest 1,000 items            | [`tagesordnungspunkte.xml`](https://maxliesegang.github.io/karlsruhe-oparl-syndication/tagesordnungspunkte.xml)               |
| Latest 100 items              | [`tagesordnungspunkte-recent.xml`](https://maxliesegang.github.io/karlsruhe-oparl-syndication/tagesordnungspunkte-recent.xml) |
| Committee and Stadtteil feeds | [`feed-index.json`](https://maxliesegang.github.io/karlsruhe-oparl-syndication/feed-index.json)                               |

Add a feed URL to any RSS/Atom reader. Use the recent feed if your reader struggles with large feeds, or choose a focused feed from the index.

## How It Works

1. **Load cache** — read the persisted stores under `docs/` (per-record `meetings/`, `papers/`, `file-contents/`, `summaries/papers/` plus the monolithic `consultations.json` / `organizations.json`) into memory.
2. **Fetch updates** — organizations (full crawl) + meetings and papers via paginated OParl API (`limit=1000`, `modified_since = lastModified − 1 day`).
3. **Enrich** — join agenda items → meetings → organizations → consultations → papers → auxiliary files, update Stadtteil matches, attribute motions to their submitting faction, and optionally refresh cached LLM paper summaries; fix OParl URLs.
4. **Generate** — build the main and recent Atom feeds, the filtered feeds under `gremien/` and `stadtteile/`, and the `index.html` landing page that links them.
5. **Persist** — write only the records that changed back to `docs/` for the next incremental run.

### Filtered feeds and categories

Every public agenda item is enriched once and then reused by all outputs. The scraper publishes:

- `gremien/<organization-id>.xml` for each referenced committee or organization.
- `stadtteile/<stadtteil-slug>.xml` for each detected Karlsruhe district.
- `feed-index.json`, a deterministic directory containing each feed's title, URL, filter id, type, and entry count.
- `index.html`, a landing page listing every feed above and every published data file. It is generated from what the run actually wrote — do not hand-edit it; change `src/landing-page.ts` instead.

Entries in every Atom feed also include categories for their organizations, Stadtteile, paper type, and — for motions — the submitting faction. Stadtteil assignment is based on the paper title and extracted text, so one item may occur in several district feeds.

The main, committee, and Stadtteil feeds contain at most `FEED_MAX_ITEMS` entries (1,000 by default). This only limits the subscription-facing XML; the stores under `docs/` remain a complete archive. The recent feed remains fixed at 100 entries.

### Related and similar papers

Every generation publishes two complementary indexes for archive viewers:

- `paper-relations.json`: `{ version: 1, papers: { "<id>": { "<otherId>": ["<reason>"] } } }`. Reasons distinguish OParl parent/child links, reference families, citations (`cites` / `cited-by`) and matching titles (`same-title`). Matching titles are heuristic evidence, not a confirmed procedural history. [JSON Schema](docs/schemas/paper-relations.schema.json).
- `paper-similar.json`: `{ version: 4, papers: { "<id>": ["<otherId>", ...] } }`. Up to five automatically selected topical recommendations, strongest first. Keys and values are the basenames of `papers/<id>.json`; read that record for the title, reference, date and authoritative source links. [JSON Schema](docs/schemas/paper-similar.schema.json).
- `paper-votes.json`: `{ version: 1, readerVersion, groups: { "<groupId>": "<name>" }, votes: { "<fileId>": { total, mayor, groups? } }, unreadable: { "<fileId>": "<reason>" }, missing?: { "<fileId>": "<YYYY-MM-DD last checked>" } }`. Roll calls of the council, read from the published pictures of the voting panel. Counts are `{ ja, nein, enthaltung, keine }`, with zeros left out; `total` includes the mayor, `groups` does not. `<fileId>` is the number at the end of the file id in `papers/<id>.json` → `auxiliaryFile`. Contains no names. [JSON Schema](docs/schemas/paper-votes.schema.json); ignore additional fields.

Similarity uses original attachment text, with substantive documents ahead of annexes and budget forms removed. It excludes explicit relations, the query's own title/reference family, routine appointment paperwork and mismatching parcel numbers. Recommendations need title-anchored topic evidence; each target family appears at most once. Missing keys mean no recommendation passed these conservative rules. Lists need not be reciprocal and do not claim completeness or a shared proceeding. Numeric scores are not part of the public contract.

Both files are linked from the generated landing page. They are data indexes for viewers; Atom entries retain their existing content. Offline quality tools are `npm run audit:similarity`, `npm run review:similarity`, and `npm run compare:similarity`; the comparison preserves original labels and records assistant judgments separately from human review.

### Places for map viewers

Use both files from one repository revision. Contract **v4** replaces the development geometry dictionary with a standalone [RFC 7946](https://www.rfc-editor.org/rfc/rfc7946) FeatureCollection. Check `version` in both files before joining. Ignore additional fields and tolerate missing artifacts in older checkouts. A change to `classifierVersion` indicates revised matching or publication rules and requires no new parser.

| File | Contents | JSON Schema 2020-12 |
| --- | --- | --- |
| [paper-orte.json](docs/paper-orte.json) | Paper links, excerpts, place descriptions and coverage for every paper | [Index schema](docs/schemas/paper-orte.schema.json) |
| [orte.geojson](docs/orte.geojson) | One Feature per published place, with the same name, kind and precision in `properties` | [FeatureCollection schema](docs/schemas/orte.schema.json) |

[stadtteile.geojson](docs/stadtteile.geojson) holds the boundaries of the 27 official Stadtteile ([schema](docs/schemas/stadtteile.schema.json)), with the official number as `Feature.id`. `properties.name` joins to `paper-stadtteile.json`; the collective name `Innenstadt` has no boundary. The optional `located` list there names the Stadtteile in which a paper's affected addresses and facilities lie, independent of the text-based `primary` and `mentioned`. Same OpenStreetMap attribution and licence as below.

For a list, load only the index. Use the basename of `papers/<id>.json` as the key. An absent `papers[id]` means no published links. To draw a map, join each link's `place` to `Feature.id`. Place IDs are opaque and can change when the catalogue is refreshed. Build a reverse index locally if needed.

```js
const id = '54129';
const links = index.papers[id] ?? [];
const labels = links.map(link => index.places[link.place].name);
const status = index.coverage[id]?.status;
const byId = new Map(collection.features.map(feature => [feature.id, feature]));
const features = links.map(link => byId.get(link.place)).filter(Boolean);
```

- `basis: "model"` means the model classified a resolved candidate as affected. `basis: "title"` means the title supplied the evidence. Neither guarantees a precise area of impact.
- Display `quote` as plain text. When `file` is present the excerpt comes from `file-contents/<file>.txt`. Optional `page` is the one-based PDF page containing the match, derived from extraction markers. With no file, the excerpt comes from the title.
- Positions are WGS 84 longitude and latitude. `precision` describes the geometry. A point may locate an address (`address`), a facility (`site`) or represent a larger feature (`representative`). An `extent` can cover a whole street, even when only a segment is affected. Support LineString and MultiLineString. The schema also accepts polygons, MultiPoint and non-nested GeometryCollection.
- Both data files carry `license` and `attribution` for the derived OpenStreetMap data. Display © OpenStreetMap contributors with the [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) attribution.

| `coverage[id].status` | Meaning |
| --- | --- |
| `no-candidates` | No eligible location in the available text. Missing text and unresolved names can also produce this status. |
| `title-only` | One eligible candidate from the title alone. Multiple title candidates are judged together. |
| `pending` | Model work is possible but no cached judgment exists. |
| `stale` | A cached judgment exists but is unusable for this run. |
| `judged` | A current judgment was applied. Zero affected places is a valid result. |

While pending or stale, only qualifying title matches are published. Optional `truncated: true` means more than 30 eligible candidates compete for the model input. It applies even when the judgment is still pending. Missing links never prove that a paper has no local effect. Generic POI names and ambiguous station names can be withheld. Junctions, partial street names and missing catalogue entries limit coverage.

#### Spatial interpretation

Read `index.spatial?.[id]` independently of `index.papers[id]`. It is optional during backfill and for older judgments. An empty `units` array means the model returned no supported unit. A missing interpretation means unknown. A truncated judgment represents only a subset. Counting links cannot establish the number of sites.

Each unit has a `form` (`site`, `segment`, `area`, `district`, `citywide` or `unknown`) and four arrays of opaque place IDs. Several units can describe distinct sites or different kinds of measure in the same paper.

| Field | Role | Evidence |
| --- | --- | --- |
| `targets` | Places directly affected | `papers[id]` |
| `boundaries` | Features delimiting an area | `spatial[id].references` |
| `endpoints` | Start or end of a segment | `spatial[id].references` |
| `locators` | Other landmarks used for orientation | `spatial[id].references` |

Join all IDs to `places` and `Feature.id`. Index only targets for affected-place searches. A planning area may have four boundaries and zero targets (33117). Two streets can identify a single intersection (54501). On 34696 the Adenauerring is the target and two side streets describe its endpoints. The catalogue geometry shows the **named feature**. It does not delimit the measure. Never draw a guessed polygon from boundary IDs or assume the whole street is affected.

The extractor reads titles, current substantive documents and referenced annexes. The model can only select candidates from this set. The committed catalogue in `data/location-gazetteer.json.gz` is refreshed separately via `npm run locations:gazetteer`. Scheduled runs prioritize recent sittings and fill archive gaps as budget permits.

Run `npm run audit:locations` offline to compare the historical publication flags and today's index on identical labelled candidates. These provisional assistant labels omit undiscovered places and cannot measure full-document recall. Add `-- --publish` to regenerate the two local files and their schemas from cached data. Only an explicit `--judge` enables paid requests in this audit.

## Local Development

**Requirements:** Node.js ≥ 24 (see `.node-version`), npm

```sh
npm ci                          # install dependencies
npm run generate                # run the full pipeline (TypeScript via tsx)
npm run serve                   # serve docs/ at http://localhost:8080
```

Other scripts:

```sh
npm run build        # compile TypeScript → dist/
npm start            # run compiled build
npm run typecheck    # type-check only
npm run lint         # ESLint
npm run format       # Prettier
```

Verbose logging: `LOG_LEVEL=debug npm run generate`

### Configuration

All options can be set via environment variables or a `.env` file at the repo root.

| Variable                                       | Default                          | Description                                          |
| ---------------------------------------------- | -------------------------------- | ---------------------------------------------------- |
| `MEETINGS_API_URL`                             | Karlsruhe endpoint               | OParl meetings list URL                              |
| `PAPERS_API_URL`                               | Karlsruhe endpoint               | OParl papers list URL                                |
| `ORGANIZATIONS_API_URL`                        | Karlsruhe endpoint               | OParl organizations list URL                         |
| `FEED_TITLE`                                   | `Alle Tagesordnungspunkte`       | Feed title                                           |
| `FEED_DESCRIPTION`                             | —                                | Feed description                                     |
| `FEED_ID` / `FEED_LINK`                        | Public GitHub Pages URL          | Feed identity and link                               |
| `FEED_FILENAME`                                | `tagesordnungspunkte.xml`        | Full feed output filename                            |
| `FEED_FILENAME_RECENT`                         | `tagesordnungspunkte-recent.xml` | Recent feed output filename                          |
| `FEED_MAX_ITEMS`                               | `1000`                           | Maximum entries in main and filtered feeds           |
| `FEED_LANGUAGE`                                | `de`                             | Feed language code                                   |
| `FEED_COPYRIGHT`                               | `Kein Copyright`                 | Feed copyright notice                                |
| `AUTHOR_NAME` / `AUTHOR_EMAIL` / `AUTHOR_LINK` | —                                | Feed author                                          |
| `EXTRACT_PDF_TEXT`                             | `true`                           | Extract text from referenced PDFs                    |
| `FETCH_ALL_PAGES`                              | `true`                           | Paginate through all API pages                       |
| `GENERATE_LLM_SUMMARIES`                       | `false`                          | Generate cached summaries for public papers          |
| `LLM_API_KEY`                                  | —                                | OpenCode Go API key                                  |
| `LLM_BASE_URL`                                 | OpenCode Go endpoint             | OpenAI-compatible API base URL                       |
| `LLM_PROVIDER`                                 | `opencode`                       | Provider adapter (currently OpenCode Go)             |
| `LLM_MODEL`                                    | `mimo-v2.6-pro`                  | Default model for all three production tasks         |
| `LLM_FALLBACK_MODEL`                           | `qwen3.8-flash`                  | Summary and location fallback, empty disables it     |
| `SUMMARY_MODEL`                                | `LLM_MODEL`                      | Paper summary model                                 |
| `MEETING_DIGEST_MODEL`                         | `LLM_MODEL`                      | Meeting preview model                               |
| `LOCATION_JUDGMENT_MODEL`                      | `LLM_MODEL`                      | Location judgment model                             |
| `SUMMARY_PROMPT_VERSION`                       | `paper-de-v9`                    | Current summary prompt version                      |
| `SUMMARY_MAX_INPUT_CHARS`                      | `150000`                         | Maximum source characters per LLM request            |
| `SUMMARY_REQUEST_TIMEOUT_MS`                   | `900000`                         | Per-request timeout (hang protection only)           |
| `SUMMARY_MINIMUM_PROMPT_VERSION`               | `paper-de-v7`                    | Oldest prompt version still published                |
| `LLM_MAX_REQUESTS_PER_RUN`                     | `300`                            | Shared limit including transport retries             |
| `LLM_CONCURRENCY`                              | `2`                              | Concurrent workers across tasks                      |
| `LLM_BUDGET_MINUTES`                           | `45`                             | Shared deadline for starting new requests            |
| `LLM_IMMEDIATE_DAYS`                           | `30`                             | Recent period in addition to upcoming meetings       |
| `LLM_HORIZON_YEARS`                            | `5`                              | Rolling historical horizon                           |
| `LLM_IMMEDIATE_MARGIN_PERCENT`                 | `-10`                            | Pacing margin for immediate work                     |
| `LLM_HORIZON_MARGIN_PERCENT`                   | `20`                             | Pacing margin for horizon work                       |
| `LLM_BACKLOG_MARGIN_PERCENT`                   | `40`                             | Pacing margin for older papers                       |
| `LLM_MAINTENANCE_MARGIN_PERCENT`               | `60`                             | Pacing margin for backlog upgrades                   |
| `PDF_BACKFILL_MAX_ITEMS_PER_RUN`               | `100`                            | Extra historical downloads after current PDFs        |
| `REQUEST_DELAY`                                | `1000`                           | Delay between API requests (ms)                      |
| `FULL_RECONCILIATION_INTERVAL_DAYS`            | `7`                              | Days between authoritative full meeting/paper crawls |
| `PDF_DOWNLOAD_TIMEOUT_MS`                      | `30000`                          | Per-PDF download timeout (ms)                        |
| `PDF_MAX_CONTENT_BYTES`                        | `52428800`                       | Max PDF download size (50 MiB)                       |

### PDF Text Extraction

With `EXTRACT_PDF_TEXT=true`, the current and preceding two calendar years have priority.
After current downloads finish, up to 100 older documents are attempted newest first.
Existing text is retained as files age. Set `PDF_BACKFILL_MAX_ITEMS_PER_RUN=0` to skip
historical downloads. PDF extraction consumes no model quota.

- Queue: up to 10 concurrent extractions, ~1 s batch delay, capped at 1000 queued items.
- Downloads share the API retry policy (3 attempts; honours `Retry-After`; retries network errors, timeouts, and 429/503) and are bounded by `PDF_DOWNLOAD_TIMEOUT_MS` and `PDF_MAX_CONTENT_BYTES`.
- Output: per-file metadata `docs/file-contents/<id>.json` plus the extracted text `docs/file-contents/<id>.txt` (the metadata never contains the text itself).
- Disable: `EXTRACT_PDF_TEXT=false`.

### LLM execution and model selection

Run `npm run models` to see the configured provider's models. Set `LLM_MODEL` for all
tasks or override individual tasks with `SUMMARY_MODEL`, `MEETING_DIGEST_MODEL` and
`LOCATION_JUDGMENT_MODEL`. The scheduled workflow reads these four settings and
`LLM_PROVIDER` from repository variables. Changing models preserves valid cached results.
For a targeted regeneration, `npm run summarize -- --paper <id> --model <model>` uses
only the selected model and replaces the stored summary on success.
`DIGEST_MODEL` applies only to the experimental monthly digest.

### Scheduling and quota

Every run derives work from the archive and valid results. Within the immediate tier,
tomorrow's preview dependencies and previews come first, followed by those for the
week-ahead preview, remaining summaries and location judgments. Previews use the
available summaries and disclose uncovered items. At least one summary is required.

Relevance uses the latest public sitting, publication date or reliably dated substantive
attachment. Download time, minutes and generic metadata refreshes do not count.
The horizon covers the last five years. Explicit references from immediate or horizon
papers promote their direct targets to at least horizon, with referenced targets first.
Earlier papers remain eligible indefinitely. Historical workers finish the eligible tasks
for one paper together, in descending date order. Missing and invalidated results retain
their priority. A prompt upgrade of a publishable result moves down one tier, with
backlog upgrades entering maintenance. Higher tiers always finish first, so sustained
demand can delay historical completion.

For each periodic allowance, the threshold is `clamp((100 + margin) × elapsedFraction − margin, 0, 100)`.
Halfway through a period, the default thresholds are 55%, 40%, 30% and 20%.
OpenCode's five-hour burst ceilings are 90%, 80%, 60% and 40%. Every window must
allow the request. The pipeline refreshes account usage after 120 seconds or 10
model requests, whichever comes first, and at resets. Missing or invalid quota
information pauses all scheduled model calls. Cached results remain available.
Usage is sampled, so in-flight work can exceed a pacing threshold. The shared request
limit includes chunks, synthesis, corrections, retries and fallbacks. An unfinished
paper restarts from scratch on a later run.

The workflow accepts the scheduling settings above as repository variables and
`max_requests` and `llm_budget_minutes` as manual inputs. The former per-task caps,
summary archive switch, cutoff and single archive margin are retired. Set
`LLM_MAX_REQUESTS_PER_RUN=0` to suppress scheduled generation. Explicit single-paper
CLI regeneration bypasses the scheduler and cooldowns.

Only unsuccessful inputs need retry state. The workflow retains fingerprints, counts
and timestamps in `data/generation-failures.json`, outside the published feed.
After the first failure, retry on the next run. Subsequent cooldowns are 1, 3, 7, 14
and 30 days, capped at one day for immediate work. Changed inputs, prompts or models
reset the cooldown. Budget stops and provider outages do not count as paper failures.
Logs show eligible work, coverage, cooldowns, deferred items, requests, retries and
fallbacks. Token totals depend on provider reporting.

### LLM paper summaries

When `GENERATE_LLM_SUMMARIES=true`, every public paper with usable extracted text is
eligible. Summaries are reused across agenda items and stored as canonical JSON under
`docs/summaries/papers/` ([JSON Schema](docs/schemas/paper-summary.schema.json)).

Cache validity is based on a SHA-256 hash of the paper metadata and current extracted text.
Changed sources are regenerated; a stale summary is never published while regeneration is
failing. Long inputs are summarized in chunks and synthesized. Provider failures do not stop
the normal feed run.
After a prompt change, older summaries stay published while they are regenerated, as long as
their version is at least `SUMMARY_MINIMUM_PROMPT_VERSION`.

The prompt forbids derived calculations, preserves qualifiers, interprets only visibly selected
checkboxes, and requires clear attribution of requests, administrative recommendations, proposals,
and decisions. It favors three to four strong key points instead of padding the result. A
deterministic grounding check rejects every numeric literal absent from the source. One focused
correction is attempted; if it still contains an unsupported number, that summary is omitted and
retried after its cooldown.

The scheduled workflow expects an `OPENCODE_API_KEY` repository secret. For a local trial:

```sh
GENERATE_LLM_SUMMARIES=true LLM_API_KEY=... npm run generate
```

To regenerate exactly one paper (reference, RIS-style `.html` name, record basename, or full OParl
id) with a chosen model, regardless of its place in the queue:

```sh
npm run summarize -- --paper 2023-0905 --model deepseek-v4-pro
```

Every feed summary is labelled as automatically generated and links remain available to the
authoritative original documents.

### Submitting faction (Antragsteller)

Motions (Antrag, Anfrage, Änderungs-/Ergänzungsantrag, Haushalt) are attributed to the council
faction that filed them. The OParl API exposes no faction entity at all, so the faction is read
from the letterhead of the paper's own PDFs, using the text that PDF extraction already produced —
no extra downloads. Papers originating in the administration (Beschlussvorlage, Informationsvorlage)
are deliberately not attributed, since they often _respond_ to a motion.

Coverage since 2024: Antrag 95%, Anfrage 92%, Haushalt 91%, Änderungs-/Ergänzungsantrag 99%;
remaining gaps are mostly papers whose PDFs have not been extracted yet.

Results are published two ways:

- `docs/paper-submitters.json` — `{ version, factions: { "<factionId>": "<display name>" }, papers: { "<recordId>": ["<factionId>"] } }`, keyed by the same `<recordId>` as `docs/papers/<recordId>.json`, which is where the paper's OParl id, reference, title and date come from. Papers with no detected submitter are omitted; `factions` always lists the full registry so a filter UI stays stable. [JSON Schema](docs/schemas/paper-submitters.schema.json).
- An Atom `<category scheme="https://github.com/karlsruhe-oparl-syndication/schema/submitter">` per faction, with `term` set to the stable faction id and `label` to the display name, plus an "Antragstellende Fraktion(en)" line in the entry body.

Faction ids (`gruene`, `cdu`, `die-linke`, …) are this project's own, since there is no OParl id to
borrow. They are treated as a public contract and never renamed or reused.

### Caching

Meetings, papers, file-contents metadata, and paper summaries are stored one file per record under `docs/meetings/`, `docs/papers/`, `docs/file-contents/`, and `docs/summaries/papers/`, so a run only rewrites the records that actually changed (keeping git history small and staying under GitHub's 100 MB-per-file limit). Consultations and organizations stay as single `docs/*.json` files. Each run is incremental — only records changed since the last run are re-fetched.

```sh
# Ignore incremental cursors and perform a full reconciliation while preserving the archive:
npm run generate -- --clear-cache

# Full reset (re-fetches and re-extracts everything):
rm -rf docs/meetings docs/papers docs/file-contents docs/*.json && npm run generate -- --clear-cache
```

## Deployment

GitHub Actions runs `npm run generate` on a schedule and commits updated `docs/` artifacts. GitHub Pages serves `docs/` directly.

To deploy manually: run `npm run generate`, commit the updated `docs/` files, and push.

## Contributing

Please run `npm run typecheck && npm run lint` before opening a PR. If your changes affect generated output, include updated `docs/` artifacts.
