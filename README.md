# Karlsruhe OParl Syndication

Atom feeds and open data files for the agenda items of Karlsruhe's city council, its committees and its district councils. A GitHub Actions job reads the city's [OParl](https://oparl.org) API every four hours and publishes the result on GitHub Pages.

**[Browse all feeds and files](https://maxliesegang.github.io/karlsruhe-oparl-syndication/)**

## Feeds

| Feed | Contents |
| --- | --- |
| [`tagesordnungspunkte.xml`](https://maxliesegang.github.io/karlsruhe-oparl-syndication/tagesordnungspunkte.xml) | Latest 500 agenda items |
| [`tagesordnungspunkte-recent.xml`](https://maxliesegang.github.io/karlsruhe-oparl-syndication/tagesordnungspunkte-recent.xml) | Latest 100 agenda items |
| [`sitzungsvorschau.xml`](https://maxliesegang.github.io/karlsruhe-oparl-syndication/sitzungsvorschau.xml) | Generated previews of sittings, one week and one day ahead |
| `gremien/<id>.xml`, `stadtteile/<name>.xml` | One feed per committee and per Stadtteil, listed in [`feed-index.json`](https://maxliesegang.github.io/karlsruhe-oparl-syndication/feed-index.json) |

Entries link to the original documents and carry categories for committee, Stadtteil, paper type and, for motions, the submitting faction.

Summaries and previews are written by a language model, labelled as such, and not checked by a person. The linked originals are authoritative.

## Data

Beyond the feeds, the site serves the archived meetings and papers, the text of their PDFs, and indexes for Stadtteile, factions, roll calls, related papers and places. Formats and JSON Schemas are described in [documentation/data-files.md](documentation/data-files.md).

## Run it locally

Requires Node.js 24 or later.

```sh
npm ci
npm run generate -- --skip-fetch --no-summaries  # rebuild from the committed archive
npm run serve                                    # http://localhost:8080
```

`--skip-fetch` makes no OParl requests, `--no-summaries` makes no model requests. Without them, `npm run generate` does a full update.

Settings come from environment variables or a `.env` file, see [documentation/configuration.md](documentation/configuration.md).

## Contributing

Run the checks before opening a pull request:

```sh
npm run typecheck && npm run lint && npm test && npm run build && npm run smoke
```

If your change affects the output, regenerate `docs/`, run `npm run validate:feed` and commit the result. [AGENTS.md](AGENTS.md) describes the architecture and the rules the code follows.

## Licence

The code is under the [MIT License](LICENSE). `orte.geojson`, `paper-orte.json`, `stadtteile.geojson` and the `located` field in `paper-stadtteile.json` are derived from OpenStreetMap: © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
