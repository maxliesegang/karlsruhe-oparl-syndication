# Places

Finds the streets, addresses and facilities a paper affects. Finding names is easy; deciding whether a paper affects them is the hard part. [data-files.md](data-files.md#places) describes the output.

| Step | Code |
| --- | --- |
| Build the gazetteer | [`osm-location-gazetteer.ts`](../src/osm-location-gazetteer.ts) |
| Match names | [`paper-location-candidates.ts`](../src/paper-location-candidates.ts) |
| Collect evidence | [`paper-locations.ts`](../src/paper-locations.ts) |
| Judge | [`paper-location-judgment-service.ts`](../src/services/paper-location-judgment-service.ts) |
| Publish | [`src/locations/`](../src/locations/), [`paper-location-index-service.ts`](../src/services/paper-location-index-service.ts) |

## Gazetteer

`data/location-gazetteer.json.gz` contains about 51,000 places from OpenStreetMap. `npm run locations:gazetteer` refreshes it over the network. A refresh can change place ids, and the affected papers are then judged again.

- Do not use coordinates from the city's own Stadtplan. Its service states no licence for reuse.
- Only civic destinations are included. Shops, stops and memorials caused false matches.
- A name found in four or more distant places counts as a category (`Bolzplatz`).
- Streets with the same name in different places are ambiguous and are not published.
- Stations named after a Stadtteil become `Bahnhof <name>`, because papers use the bare name for the Stadtteil.

## Matching

- Matching starts from an index of first words. A single regular expression with 5,000 alternatives took minutes, this takes about 30 seconds for the archive.
- There are a few spelling variants (`Str.`, `ss`) but no fuzzy matching.
- `isGenericName` drops names such as `Realschule` or `Halle 1`. Before adding one, look at the papers it matches: `Festhalle` and `Wasserturm` are nearly always right.
- Bump `LOCATION_EXTRACTION_VERSION` when rules change.

## Evidence

- Read are the title, the paper's own document and the annexes it refers to. Other annexes contained mostly irrelevant places and are kept only for the audit. Minutes are excluded.
- If no document is recognisable as the paper's own, all files except annexes are used.
- The rules for `primary` and `mentioned` only prepare the selection. About half of their `primary` hits in body text were wrong, so nothing from the body is published without the model.

## Judgment

- The model receives up to 30 candidates with quotes and labels each `affected`, `context` or `none`. It answers with ids and cannot add places.
- A paper with a single candidate from the title needs no model. Several candidates are always judged, because they may describe the edges of one area.
- `location-de-v3` also asks for spatial roles. The minimum version is v2, because v1 split lists of sites arbitrarily.
- `src/locations/spatial.ts` checks the roles. Places that only serve as boundaries or orientation must not appear in `papers[id]`. Do not derive polygons or shortened lines from them.
- Until a paper is judged, only places from its title are published.

Bare station names such as `Dammerstock` need station context even after a judgment, because the model mistook other places for them.

## Quality

`npm run audit:locations` compares the index with 50 labelled papers in `src/spike/fixtures/location-review.md`. On 2026-12-26, 99% of the published places were labelled affected (83 of 84), and 94% of the labelled affected places were published (83 of 88). The labels are an assistant's and do not cover places the extractor never found, so real coverage is unknown.

- `-- --publish` rebuilds the place files and schemas from the cache.
- `-- --judge <n>` makes paid requests.

Known gaps:

- Junctions (`A-Straße/B-Straße`) and abbreviated lists (`Kriegs-/Brauerstraße`) are not resolved.
- A section of a street is published as the whole street.
- Places missing from OpenStreetMap, such as the Turmbergbahn, are not found.
- Some facilities appear twice, for example the Badisches Staatstheater.
- `Carl-Benz-Schule Wettersbach` matches the vocational school of the same name.
