# Spatial scope review

Exploratory examples from the Karlsruhe archive. These are working interpretations for review, excluded from the automated precision score. Compare the title, passage and original attachment before assigning a label.

| Antrag | Proposed interpretation | What to check |
| --- | --- | --- |
| [52563](../../../docs/papers/52563.json) | One named site | Wiesenstraße 40 identifies a project. Its address point cannot supply the boundary of the development plan. |
| [54501](../../../docs/papers/54501.json) | Multiple sites | The Mitfahrbänke list includes separate addresses, but Tullaweg and Wiesenäckerweg describe one corner. Group by list row. |
| [33117](../../../docs/papers/33117.json) | Area | Directional phrases around Erzbergerstraße, New-York-Straße and Lilienthalstraße delimit a planning area. The streets are references to its boundaries. |
| [34696](../../../docs/papers/34696.json) | Segment | The measure concerns Adenauerring. Am Fasanengarten and Lärchenallee identify its endpoints. |

For a future evaluation, label spatial form (site, segment, area, citywide, mixed, unknown) separately from the number of affected units (one, multiple, unknown). Mark each reference as a target, boundary or contextual mention. Allow incomplete geometry and require source evidence for each grouping. A citywide policy can also name individual sites. Keep unknown for incomplete material.

Use the link distributions from `npm run audit:locations` to stratify a fresh sample, including papers with zero published links. Review full documents without seeing the extractor output, then compare form, grouping and role separately. Hold out entire papers from rule and prompt tuning.

## Pilot on 2026-12-25

Eight targeted public papers were judged with mimo-v2.6-pro and location-de-v3. The four examples above returned the expected broad forms. The classification is an interpretation of the supplied excerpts. No polygons or clipped street lines were inferred.

| Paper | Result | Observation |
| --- | --- | --- |
| 52563 | One site | Wiesenstraße 40 is the target and the street provides orientation. |
| 54501 | Five sites from seven targets | Two pairs of street names each describe one corner. Missing candidates still limit coverage. |
| 33117 | One area | Four boundaries and no affected street. A viewer needs the spatial entry even when there are no direct links. |
| 34696 | One segment | Adenauerring with two endpoints. |
| 54129 | One site | Ottostraße retained, contractor's address excluded. |
| 54138 | No units | Donation recipients excluded. |
| 54238 | Sixteen sites | The sixteen recognized school candidates were all grouped separately. This does not establish completeness of the school list. |
| 54541 | One site | The model also proposed the station named Dammerstock as a locator. The publication guard removes that unsubstantiated station reference. |

The pilot supports publishing optional groups with source links. These selected examples do not establish an accuracy rate, and the district and citywide forms still need independent examples. Cached responses in `docs/locations/papers/` reproduce the projection without new requests.
