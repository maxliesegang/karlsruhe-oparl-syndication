# Configuration

Settings are environment variables, read from the shell or a `.env` file in the repository root. [`src/config.ts`](../src/config.ts) defines and validates them.

## Pipeline

| Variable | Default | Purpose |
| --- | --- | --- |
| `LOG_LEVEL` | `info` | Set to `debug` for details |
| `MEETINGS_API_URL`, `PAPERS_API_URL`, `ORGANIZATIONS_API_URL` | Karlsruhe, `web2` | OParl list endpoints |
| `REQUEST_DELAY` | `1000` | Milliseconds between OParl requests |
| `FETCH_ALL_PAGES` | `true` | `false` stops after the first page |
| `FULL_RECONCILIATION_INTERVAL_DAYS` | `7` | Days between full crawls of meetings and papers |
| `EXTRACT_PDF_TEXT` | `true` | Download PDFs and extract their text |
| `PDF_BACKFILL_MAX_ITEMS_PER_RUN` | `100` | Older PDFs per run, after the current ones |
| `PDF_DOWNLOAD_TIMEOUT_MS` | `30000` | Timeout per PDF |
| `PDF_MAX_CONTENT_BYTES` | `52428800` | Largest PDF to download |
| `VOTE_PANEL_MAX_FILES_PER_RUN` | `300` | Roll-call pictures read per run, `0` turns it off |
| `VOTE_PANEL_CONCURRENCY` | `2` | Text recognition workers |

## Feeds

| Variable | Default |
| --- | --- |
| `FEED_TITLE` | `Alle Tagesordnungspunkte` |
| `FEED_DESCRIPTION`, `FEED_COPYRIGHT` | See `src/config.ts` |
| `FEED_ID`, `FEED_LINK` | GitHub Pages URL |
| `FEED_LANGUAGE` | `de` |
| `FEED_FILENAME` | `tagesordnungspunkte.xml` |
| `FEED_FILENAME_RECENT` | `tagesordnungspunkte-recent.xml` |
| `MEETING_DIGEST_FEED_FILENAME` | `sitzungsvorschau.xml` |
| `FEED_MAX_ITEMS` | `500`, for the main and the filtered feeds |
| `AUTHOR_NAME`, `AUTHOR_EMAIL`, `AUTHOR_LINK` | See `src/config.ts` |

## Language model

[llm.md](llm.md) explains how these work together.

| Variable | Default | Purpose |
| --- | --- | --- |
| `GENERATE_LLM_SUMMARIES` | `false` | Generate summaries and location judgments |
| `GENERATE_MEETING_DIGESTS` | `true` | Generate meeting previews if a key is set |
| `LLM_API_KEY` | none | Without a key, only cached results are used |
| `LLM_PROVIDER` | `opencode` | Provider adapter |
| `LLM_BASE_URL` | OpenCode Go | OpenAI-compatible endpoint |
| `LLM_MODEL` | `mimo-v2.6-pro` | Model for all tasks |
| `SUMMARY_MODEL`, `MEETING_DIGEST_MODEL`, `LOCATION_JUDGMENT_MODEL` | `LLM_MODEL` | Model for one task |
| `LLM_FALLBACK_MODEL` | `qwen3.8-flash` | For summaries and location judgments. Empty disables it |
| `LLM_MAX_REQUESTS_PER_RUN` | `300` | All tasks and retries together, `0` stops generation |
| `LLM_BUDGET_MINUTES` | `45` | No new requests after this time |
| `LLM_CONCURRENCY` | `2` | Parallel workers |
| `LLM_IMMEDIATE_DAYS` | `30` | How far back "immediate" reaches |
| `LLM_HORIZON_YEARS` | `5` | How far back "horizon" reaches |
| `LLM_IMMEDIATE_MARGIN_PERCENT` | `-10` | Quota pacing per tier |
| `LLM_HORIZON_MARGIN_PERCENT` | `20` | |
| `LLM_BACKLOG_MARGIN_PERCENT` | `40` | |
| `LLM_MAINTENANCE_MARGIN_PERCENT` | `60` | |
| `SUMMARY_MAX_INPUT_CHARS` | `150000` | Longer papers are split |
| `SUMMARY_REQUEST_TIMEOUT_MS` | `900000` | Summaries and location judgments |
| `DIGEST_REQUEST_TIMEOUT_MS` | `900000` | Meeting previews and the digest spike |
| `DIGEST_MODEL` | `mimo-v2.5-pro` | Digest spike only |
| `SUMMARY_PROMPT_VERSION` | `paper-de-v9` | |
| `SUMMARY_MINIMUM_PROMPT_VERSION` | `paper-de-v7` | Oldest version still published |
| `LOCATION_JUDGMENT_PROMPT_VERSION` | `location-de-v3` | |
| `LOCATION_JUDGMENT_MINIMUM_PROMPT_VERSION` | `location-de-v2` | Oldest version still published |
| `MEETING_DIGEST_PROMPT_VERSION` | `meeting-de-v2` | |

## GitHub Actions

[`daily_generation.yml`](../.github/workflows/daily_generation.yml) reads the scheduling and model settings from repository variables of the same name; the file lists which. A manual run can override the request and time limits.

| Secret | Purpose |
| --- | --- |
| `OPENCODE_API_KEY` | Passed on as `LLM_API_KEY` |
| `VIEWER_DISPATCH_TOKEN` | Fine-grained token for `karlsruhe-oparl-viewer` with "Contents: read and write", used to trigger its rebuild |
