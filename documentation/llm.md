# Language model work

A model writes paper summaries and meeting previews and judges which places a paper affects. The code is in [`src/services/llm/`](../src/services/llm/). If anything fails, the feed is still published from cached results.

## Caching

- Every result is stored with a hash of its input (`sourceHash`) and its prompt version. A current result is never generated again.
- Results with an outdated hash are not published. The file stays on disk until it is replaced.
- The model is not part of the cache key. Changing `LLM_MODEL` keeps existing results, and each record names the model that wrote it.
- Results from an older prompt stay published down to the minimum version and are upgraded later. With every prompt bump, decide the minimum: keep it for changes in style, raise it if old texts are now wrong. Raising it hides them immediately.

## Scheduling

Each run plans its work anew, in four tiers:

| Tier | Papers |
| --- | --- |
| `immediate` | Upcoming, or from the last 30 days |
| `horizon` | From the last five years, or directly referenced by a paper in the first two tiers |
| `backlog` | Older |
| `maintenance` | Prompt upgrades from the backlog |

- A paper's date is the latest of its public sitting, publication and substantive attachments. Minutes and metadata updates do not count.
- Upgrading a result that is still publishable counts one tier lower.
- Within `immediate`: summaries needed for tomorrow's previews, those previews, the same for the week-ahead previews, other summaries, then location judgments. In the other tiers a worker finishes all tasks of one paper, newest first.
- A tier starts only when the one before it is done.
- A failed input is retried in the next run, then after 1, 3, 7, 14 and 30 days, or at most one day for `immediate`. `data/generation-failures.json` stores only fingerprints, counts and times. Budget stops and provider outages do not count as failures.

## Budget

All tasks share one `LlmRunBudget`: 300 requests including retries, and 45 minutes for starting new ones. The budget limits a run, never a single request. Do not lower output or input limits to save money if that can make a summary worse.

The run also reads the account's usage from OpenCode's `/usage` endpoint, which is undocumented and covers all projects on the account. It is read again after 2 minutes, 10 requests or a window reset. If it is missing or malformed, all scheduled requests pause.

- Weekly and monthly windows are paced. A tier may run while usage is below `clamp((100 + margin) × elapsed − margin, 0, 100)`. With margins of −10, 20, 40 and 60, that is 55, 40, 30 and 20% halfway through.
- The five-hour window has fixed limits of 90, 80, 60 and 40%.
- Every window must allow the request.

Pacing exists because a fixed limit lets old papers use up the quota early and block new ones.

To add a task, put it in `tasks/`, choose its model in `models.ts`, create jobs with `createJob` and plan them in `work-planner.ts`. Pass budget, metrics and tier on to the client. Let `LlmBudgetStop` reach the queue. A new provider implements `LlmProvider`, is registered in `resolveProvider`, and must use the `fetch` it is given, because that is where requests are counted.

## Requests

- OpenCode rejects requests without the `x-opencode-session` header with HTTP 400. All requests for one paper share a session.
- An empty or unparseable response is retried up to three times, then once with the fallback model. The client first tries to recover JSON from code fences and `<think>` blocks. Previews and `npm run summarize` have no fallback.
- The run warns when the fallback writes more than 20% of the summaries. That usually means the main model has a problem.
- `MAX_OUTPUT_TOKENS` includes the model's reasoning. If it is too low, the response comes back empty, not shortened. It is a guard against runaway output, not a budget.
- `SUMMARY_MAX_INPUT_CHARS` is limited by request duration, not by the context window. At 400,000 characters `mimo-v2.6-pro` ran into the timeout then in place (240 s). Time the largest request before raising it.
- If all attempts of a task fail, the log says `attempt(s) failed this run`. The workflow searches for this phrase and turns red after publishing. Keep the wording. An expired key once went unnoticed for two days without it.

### Models

`npm run models` shows what is available. There is no list in the code, since the endpoint rejects unknown models itself. Results from 2026-10-21:

| Model | Result |
| --- | --- |
| `mimo-v2.6-pro` | Default. 33 of 34 papers, median 18 s, the most concrete texts |
| `qwen3.8-flash` | Fallback. 15 of 15, median 131 s, vaguer. Chosen because it is from another model family and answers papers the default leaves empty |
| `mimo-v2.6-flash` | 15 of 15, median 19 s. Alternative if the fallback becomes too slow |
| `glm-5.3-flash` | Former default, mostly empty by October |
| `kimi-k3` | Good texts, empty on 4 of 15 |
| `mimo-v2.5` | Tends to fail on the same papers as the default |
| `glm-5.3` | Fails with no output |

The adapter does not support the protocols of `claude-haiku-5-5` and `gpt-5.6-luna`. Some empty responses may have been caused by an output limit that was too low until 2026-11-04.

## Paper summaries

**No outcomes.** A summary belongs to a paper but appears on every agenda item that deals with it. It therefore describes what the paper proposes and never a result, date or agenda number. Otherwise one committee's decision shows up on another's entry, as happened before `paper-de-v7`. The feed prints each sitting's own OParl `result` separately. Keep that line; it is the only statement of the outcome.

**Input.**

- The hash covers metadata, consulting bodies with their roles, attachment names and text. Results, dates and attachment order are left out, so they cause no regeneration. Do not add results to `PaperSummaryConsultationContext`.
- Minutes and voting results are left out (`isMeetingRecordAttachment`). They caused about half of all regenerations without changing the content.
- `stripTemplateBoilerplate` removes the scheduling table and the checkbox form of the city's template. The table's end is recognised by the shape of its rows. Ending it at the next heading or by line length deleted real content.
- The administration's own Kurzfassung goes into the context of every chunk. It must be extracted before stripping. It is often worded as a decision, which the prompt addresses.

**Text.** At most two sentences and about 400 characters, since it is also the feed preview. Amounts, dates and reasons go into key points that do not repeat it. Sources under 1,000 characters get no key points, because the model pads them.

**Checks** on the model's answer:

- Every number must occur in the source. Only the spelling may differ (`5000` and `5.000`, `31.05.2027` and `31. Mai 2027`). Conversions and sums are rejected. After one failed correction the paper gets no summary.
- References to numbered parts ("Ziffer 2") are sent back once, because readers cannot resolve them. If they remain, the run only logs a warning.
- The model supplies a verbatim quote for each key point, and `findKeyPointSource` locates it and derives file and page. Never ask the model for the file or page; it would invent them. Points without a match are published without a link.
- Link to `accessUrl`. `downloadUrl` forces a download and loses the page.

Put corrections of rare mistakes into the retry hint, not the system prompt. That needs no new prompt version.

## Meeting previews

Previews appear 7 days and 1 day before a public sitting, as separate records (`<id>-week`, `<id>-day`).

- They are composed from summaries, titles, the bodies involved, Stadtteile and factions, without reading PDFs. Use only the summaries certified as current in this run, not the store.
- The input states this body's role and the full sequence of consultations. Without it the model called items "zur Entscheidung" that a body only took note of.
- The sitting is still ahead, so the prompt forbids outcomes for it. Past results of other bodies may be cited with body and date.
- Items without a summary are listed by title and counted in the entry. Standing items such as "Verschiedenes" are dropped, residents' question time is kept. A sitting without any summary gets no preview.
- Entries are dated to the sitting, which keeps the feed deterministic.
- A response with missing fields is requested again, one with wrong types is not.

## Decisions on operation

- One job does everything. Runs took 2 to 9 minutes including model work when this was decided on 2026-11-04. A second workflow would have meant two writers on `main`.
- The schedule avoids the full hour, because GitHub started those runs 6 to 8 hours late.
