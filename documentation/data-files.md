# Data files

Everything is served from `https://maxliesegang.github.io/karlsruhe-oparl-syndication/`. In the repository the files are under `docs/`.

## Conventions

- `<id>` is the last path segment of a record's OParl id. `papers/54129.json` holds `…/papers/vo/54129`. The full id cannot be rebuilt from `<id>`, because papers live under both `papers/ag/` and `papers/vo/`; read the record.
- Do not use a paper's `reference` as a key. References are not unique.
- Indexes leave out papers they have nothing to say about. A missing key means "nothing found", not "nothing there".
- Check `version` where there is one: it changes on incompatible changes. Ignore unknown fields. `classifierVersion` and `readerVersion` mark new detection rules and need no new parser.
- When you join files, take them all from the same commit.

## Records

| Path | Contents |
| --- | --- |
| `papers/<id>.json` | Paper as returned by OParl |
| `meetings/<id>.json` | Meeting with its agenda items |
| `organizations.json` | Committees and offices |
| `consultations.json` | Only consultations whose paper is not in the archive. The others are in `papers/<id>.json` → `consultation` |
| `file-contents/<id>.json`, `.txt` | Attachment metadata and extracted PDF text |
| `summaries/papers/<id>.json` | Generated summary ([schema](../docs/schemas/paper-summary.schema.json)) |
| `digests/meetings/<id>-week.json`, `-day.json` | Generated meeting preview |
| `locations/papers/<id>.json` | Model judgment behind `paper-orte.json` |

The archive only grows. A record is removed when OParl marks it `deleted`, not when the API stops listing it.

A stored summary or location judgment can be out of date until it is regenerated. The feeds and `paper-orte.json` use only current ones.

In a summary, `keyPointSources[i]` belongs to `keyPoints[i]` and is `null` where no passage was found. It shows where a point comes from, not that the passage proves all of it. To open the PDF at `page`, append `#page=N` to the file's `accessUrl`; `downloadUrl` forces a download.

## Indexes

All are keyed by paper `<id>` unless noted.

| File | Entry | Schema |
| --- | --- | --- |
| `paper-submitters.json` | `["<factionId>"]` | [schema](../docs/schemas/paper-submitters.schema.json) |
| `paper-stadtteile.json` | `{ primary?, mentioned?, located? }` | [schema](../docs/schemas/paper-stadtteile.schema.json) |
| `paper-relations.json` | `{ "<otherId>": ["<reason>"] }` | [schema](../docs/schemas/paper-relations.schema.json) |
| `paper-similar.json` | `["<otherId>"]`, best first, at most five | [schema](../docs/schemas/paper-similar.schema.json) |
| `paper-votes.json` | `{ total, mayor, groups? }`, keyed by attachment `<id>` | [schema](../docs/schemas/paper-votes.schema.json) |
| `paper-orte.json` | Places, see below | [schema](../docs/schemas/paper-orte.schema.json) |

**Submitters.** Read from the letterhead of motions, since OParl has no faction data. `factions` lists every known faction. Its ids are stable, and the Atom category `https://github.com/karlsruhe-oparl-syndication/schema/submitter` uses the same ones. Papers from the administration are not attributed.

**Stadtteile.** `primary` means the paper is about the Stadtteil and feeds the Stadtteil feeds. `mentioned` is a passing reference. `located` means an affected address or facility lies there according to map data, independent of the other two. `Innenstadt` collects papers that name neither Innenstadt-Ost nor Innenstadt-West. `stadtteile.geojson` ([schema](../docs/schemas/stadtteile.schema.json)) has the boundaries of the 27 official Stadtteile, but none for `Innenstadt`. Join on `properties.name`.

**Relations.** Links within one matter, each with its reason:

| Reason | Meaning |
| --- | --- |
| `superordinated`, `subordinated` | OParl's own link, naming the other paper's role |
| `reference-family` | Same base reference, such as `2021/0167` and `2021/0167/1` |
| `cites`, `cited-by` | This paper cites the other, or is cited by it |
| `same-title` | Identical title. A hint, not a confirmed connection |

**Similar papers.** Automatic recommendations by topic, without the papers already listed as relations. Lists need not be reciprocal.

**Votes.** Council roll calls read from pictures of the voting panel. Counts are `{ ja, nein, enthaltung, keine }` with zeros left out. `total` includes the mayor, `groups` does not. `groups` is missing when not every label was readable. There are no names of members.

## Places

`paper-orte.json` links papers to places. `orte.geojson` ([schema](../docs/schemas/orte.schema.json)) holds one GeoJSON feature per place. Both must have the same `version`. Place ids are opaque and can change.

```js
const links = index.papers[id] ?? [];
const byId = new Map(collection.features.map((feature) => [feature.id, feature]));
const features = links.map((link) => byId.get(link.place)).filter(Boolean);
```

Each link has a `quote` as evidence. With `file`, it comes from `file-contents/<file>.txt`, optionally with a PDF `page`; without, from the title. `basis` is `model` if a language model judged the place as affected, and `title` if only the title names it.

`precision` says what the geometry shows: an `address`, a `site`, the `extent` of a street, or a `representative` point for something larger. An extent covers the whole street even if only part of it is affected.

`coverage[id].status` exists for every paper:

| Status | Meaning |
| --- | --- |
| `no-candidates` | No usable place found. Also applies when the text is missing |
| `title-only` | One place, from the title. No model needed |
| `pending` | Not judged yet. Only title matches are published |
| `stale` | The judgment is out of date. Only title matches are published |
| `judged` | Judged. Zero affected places is a valid result |

`truncated: true` means there were more than 30 candidates and only the 30 strongest are considered.

### Spatial roles

`spatial[id]`, where present, says how the places relate. Each unit has a `form` (`site`, `segment`, `area`, `district`, `citywide`, `unknown`) and four lists of place ids:

| List | Role | Evidence in |
| --- | --- | --- |
| `targets` | Directly affected | `papers[id]` |
| `boundaries` | Delimit an area | `spatial[id].references` |
| `endpoints` | Start and end of a segment | `spatial[id].references` |
| `locators` | Orientation only | `spatial[id].references` |

A paper can have units without any target: a planning area described by four streets has four boundaries and no entry in `papers`. Use only `targets` to search for affected places. Do not draw an area from its boundaries; the geometry shows the named streets, not the measure.

Known gaps: junctions, abbreviated street lists, generic names and places missing from OpenStreetMap.

`paper-orte.json`, `orte.geojson` and `stadtteile.geojson` require the attribution © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
