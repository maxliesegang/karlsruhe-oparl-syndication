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

- `paper-relations.json`: `{ version: 1, papers: { "<id>": { "<otherId>": ["<reason>"] } } }`. Reasons distinguish OParl parent/child links, reference families, citations (`cites` / `cited-by`) and matching titles (`same-title`). Matching titles are heuristic evidence, not a confirmed procedural history.
- `paper-similar.json`: `{ version: 3, papers: { "<id>": ["<otherId>", ...] } }`. Up to three automatically selected topical recommendations, strongest first. Keys and values are the basenames of `papers/<id>.json`; read that record for the title, reference, date and authoritative source links.

Similarity uses original attachment text, with substantive documents ahead of annexes and budget forms removed. It excludes explicit relations, the query's own title/reference family, routine appointment paperwork and mismatching parcel numbers. Recommendations need title-anchored topic evidence; each target family appears at most once. Missing keys mean no recommendation passed these conservative rules. Lists need not be reciprocal and do not claim completeness or a shared proceeding. Numeric scores are not part of the public contract.

Both files are linked from the generated landing page. They are data indexes for viewers; Atom entries retain their existing content. Offline quality tools are `npm run audit:similarity`, `npm run review:similarity`, and `npm run compare:similarity`; the comparison preserves original labels and records assistant judgments separately from human review.

### Places (`paper-orte.json`)

Every generation publishes the streets, addresses and facilities each paper is about, for map viewers:

`{ version: 1, license, attribution, places: { "<placeId>": { name, kind, precision, geometry } }, papers: { "<id>": [ { place, basis, quote, file? } ] } }`

- `basis: "model"`: a language model judged the place affected by the paper, choosing only among places the extractor found in its title and attachments (papers dated 2026 or later). `basis: "title"`: the paper's own title names the place; this is all that is published for papers no model has judged.
- `quote` is the text passage the place was found in; `file` names `file-contents/<file>.txt` when it came from an attachment.
- `precision` says what the geometry stands for: an `address` or `site` point, an `extent` (a street as a line) or a `representative` point for a larger area. Streets are not pins.
- Geometry comes from OpenStreetMap: © OpenStreetMap contributors, [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). The place catalogue is committed as `data/location-gazetteer.json.gz` and refreshed with `npm run locations:gazetteer`; the scheduled run does not download it.

Coverage is incomplete by design: ambiguous names (`Hauptstraße` exists in several Stadtteile), junctions and places missing from OpenStreetMap are left out rather than guessed. `npm run audit:locations` reports what the index contains.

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
| `LLM_MODEL`                                    | `mimo-v2.5`                      | Model used for summaries                             |
| `SUMMARY_PROMPT_VERSION`                       | `paper-de-v3`                    | Cache-busting prompt version                         |
| `SUMMARY_MAX_ITEMS_PER_RUN`                    | `100`                            | Maximum papers generated per run                     |
| `SUMMARY_MAX_INPUT_CHARS`                      | `400000`                         | Maximum source characters per LLM request            |
| `SUMMARY_CONCURRENCY`                          | `2`                              | Concurrent paper-summary jobs                        |
| `SUMMARY_REQUEST_TIMEOUT_MS`                   | `900000`                         | Per-request timeout (hang protection only)           |
| `LLM_BUDGET_MINUTES`                           | `45`                             | Wall-clock LLM budget per run, shared by all steps   |
| `SUMMARY_WINDOW_DAYS`                          | `400`                            | Latest sitting this recent → summarized first        |
| `SUMMARY_MINIMUM_PROMPT_VERSION`               | `paper-de-v7`                    | Oldest prompt version still published                |
| `LLM_ARCHIVE_MARGIN_PERCENT`                   | `10`                             | Margin of the archive's linear quota pacing line     |
| `REQUEST_DELAY`                                | `1000`                           | Delay between API requests (ms)                      |
| `FULL_RECONCILIATION_INTERVAL_DAYS`            | `7`                              | Days between authoritative full meeting/paper crawls |
| `PDF_DOWNLOAD_TIMEOUT_MS`                      | `30000`                          | Per-PDF download timeout (ms)                        |
| `PDF_MAX_CONTENT_BYTES`                        | `52428800`                       | Max PDF download size (50 MiB)                       |

### PDF Text Extraction

Papers reference auxiliary PDF files. When `EXTRACT_PDF_TEXT=true`, recent files (modified within the last 3 years) are fetched and parsed. Extracted text is used for Stadtteil (neighbourhood) detection.

- Queue: up to 10 concurrent extractions, ~1 s batch delay, capped at 1000 queued items.
- Downloads share the API retry policy (3 attempts; honours `Retry-After`; retries network errors, timeouts, and 429/503) and are bounded by `PDF_DOWNLOAD_TIMEOUT_MS` and `PDF_MAX_CONTENT_BYTES`.
- Output: per-file metadata `docs/file-contents/<id>.json` plus the extracted text `docs/file-contents/<id>.txt` (the metadata never contains the text itself).
- Disable: `EXTRACT_PDF_TEXT=false`.

### LLM paper summaries

When `GENERATE_LLM_SUMMARIES=true`, public agenda items whose paper has extracted attachment
text receive a concise German summary. Papers whose latest sitting is within `SUMMARY_WINDOW_DAYS`
(400) come first; capacity a run has left over backfills older papers, newest first, while the
OpenCode account's weekly and monthly usage is below an even spread over the window
(`LLM_ARCHIVE_MARGIN_PERCENT`). Summaries are generated once per
paper, reused across agenda items and stored as canonical per-record JSON under
`docs/summaries/papers/`.

Cache validity is based on a SHA-256 hash of the paper metadata and current extracted text.
Changed sources are regenerated; a stale summary is never published while regeneration is
failing. Long inputs are summarized in chunks and synthesized. Provider failures do not stop
the normal feed run; `SUMMARY_MAX_ITEMS_PER_RUN` and `LLM_BUDGET_MINUTES` bound each run.
After a prompt change, older summaries stay published while they are regenerated, as long as
their version is at least `SUMMARY_MINIMUM_PROMPT_VERSION`.

The prompt forbids derived calculations, preserves qualifiers, interprets only visibly selected
checkboxes, and requires clear attribution of requests, administrative recommendations, proposals,
and decisions. It favors three to four strong key points instead of padding the result. A
deterministic grounding check rejects every numeric literal absent from the source. One focused
correction is attempted; if it still contains an unsupported number, that summary is omitted and
retried on the next run.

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

- `docs/paper-submitters.json` — `{ version, factions: { "<factionId>": "<display name>" }, papers: { "<recordId>": ["<factionId>"] } }`, keyed by the same `<recordId>` as `docs/papers/<recordId>.json`, which is where the paper's OParl id, reference, title and date come from. Papers with no detected submitter are omitted; `factions` always lists the full registry so a filter UI stays stable.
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
