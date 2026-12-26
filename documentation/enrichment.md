# Enrichment

How the indexes over papers are built. [data-files.md](data-files.md) describes their formats.

## Stadtteile

Code: [`karlsruhe-districts.ts`](../src/karlsruhe-districts.ts), [`paper-district-index-service.ts`](../src/services/paper-district-index-service.ts)

A name in the text does not make a paper about that Stadtteil: distribution lists name most of them at once. Evidence is graded:

- `primary`: an Ortschaftsrat or Ortsverwaltung is consulted, the title names it, an attachment names it in the first 1,500 characters, or it occurs at least twice.
- `mentioned`: a single passing occurrence. Published, but not used in feeds.
- Dropped: only occurs in a list of at least 8 Stadtteile within 400 characters, or in an inventory of offices.

Rules to keep:

- All names are matched by one regular expression, longest first. This is 4.5 times faster than one per name, gives positions, and lets `Innenstadt-Ost` win over `Innenstadt`.
- If the title names a specific Stadtteil and the paper's own document is available, annexes and maps count only as supporting evidence. A consulted Ortschaftsrat must not trigger this: for the 2026 playground paper the affected sites were only in the annex.
- `Innenstadt` is a collective name for texts that specify neither half. Counting them for both would distort two feeds.
- `Aue` is not an alias because it is an ordinary word.
- Adjectives such as `Durlacher` are listed individually and ignored before street names. Durlacher Allee is in the Oststadt.
- The index is updated incrementally. Bump `PAPER_DISTRICT_CLASSIFIER_VERSION` on every rule or name change to rebuild it.

`primary` can still include Stadtteile a citywide paper only compares. A limit on their number would lose legitimate papers. Names glued to digits in tables are not found.

`located` comes from the place index and `stadtteile.geojson`. It covers affected addresses and facilities, not streets, and is rebuilt every run. It does not reach the feeds.

The boundaries come from OpenStreetMap. The refresh fails if a name does not match the registry or a ring is not closed.

## Submitting factions

Code: [`paper-submitters.ts`](../src/paper-submitters.ts)

OParl has no usable faction data here. Persons, memberships and originator fields were checked, so do not fetch them for this. The faction is read from the letterhead in the extracted text.

- Only motions are attributed (Antrag, Anfrage, Änderungs- and Ergänzungsantrag, Haushalt). Papers from the administration often answer a motion and would be credited to the wrong side.
- The faction list is closed, which also filters out false matches. To retire a faction, remove its aliases and keep its id.
- `FÜR` and `Die Linke` are matched case-sensitively because they are ordinary words.
- The index is rebuilt every run, which takes about 0.1 s.

Coverage since 2024 is 91 to 99%, depending on the paper type. Most gaps are papers without extracted text.

## Relations

Code: [`paper-relations.ts`](../src/paper-relations.ts)

Relations connect papers of the same matter, not of the same topic.

- Minutes are not read for citations. They list every item of a sitting.
- Ambiguous references are dropped, as are numbers that look like year ranges (`2023/2024`).
- Papers with the same title are linked in chronological order, not each with every other. `GENERIC_TITLE_PATTERN` excludes routine titles.
- An Änderungsantrag has the Vorlage it amends as its `subordinatedPaper`. That is how Karlsruhe uses the field.
- Only direct relations are published. Followed transitively, budget reports would join 347 papers into one group.

## Similar papers

Code: [`paper-similarity.ts`](../src/paper-similarity.ts), [`paper-similarity-policy.ts`](../src/paper-similarity-policy.ts), [`paper-similarity-index-service.ts`](../src/services/paper-similarity-index-service.ts)

TF-IDF over the title and the first 3,000 characters, own document before annexes. A similarity of 0.1 is required but not enough: high scores are often routine papers with the same wording. The policy therefore also requires topic evidence tied to the title, excludes routine appointments and different parcel numbers, and allows one result per matter.

- Scores are not published. They change with every new paper and would rewrite the whole file.
- Bump `PAPER_SIMILARITY_SCORING_VERSION` for scoring changes. The published `version` covers only the format.
- The cleanup in `paper-similarity-source.ts` is for similarity only. Applied to summaries, it would change their hashes.

Evaluation:

- `npm run audit:similarity` tests whether cited papers are found. On 2026-10-26, 61% were in the top ten.
- `npm run compare:similarity` checks the final selection against reviewed pairs in `src/spike/fixtures/`: 70 of 76 recommendations were useful. The labels are mostly by an assistant and the sample was used for tuning, so this is not an independent measurement.
- The comparison only runs on the `docs/` of commit `49cf5c5af`. Create a worktree, check out that `docs/` and copy the current `src/` into it.
- `npm run review:similarity -- --context` writes source excerpts for reviewing. Keep existing labels. Assistant labels carry a `reviewer: assistant` comment. Leave unreviewed pairs blank and use `?` for unclear ones.

## Roll calls

Code: [`vote-panel.ts`](../src/vote-panel.ts), [`vote-panel-reader.ts`](../src/services/vote-panel-reader.ts), [`paper-vote-index-service.ts`](../src/services/paper-vote-index-service.ts)

The city publishes votes only as PDFs with a screenshot of the voting panel. The reader finds the tiles by colour and size, since the layout has changed four times, and reads the labels with tesseract.js.

- A vote is published only if the counted tiles match the totals printed on the panel, and group results only if every label was read. Do not relax this to gain coverage: there is no other check, and a wrong vote is worse than none.
- Never publish names, although the panel shows them.
- Labels such as `FW|FÜR` remain a joint group.
- Missing files (404) are retried after 30 days, unreadable ones only after a bump of `VOTE_READER_VERSION`. A file replaced under the same id is not read again; delete its entry to force it.

In a test on 58 unseen files, 56 were readable and 51 of those had group results. Pictures up to 1,024 pixels wide, mostly from 2021 and 2022, rarely yield groups.
