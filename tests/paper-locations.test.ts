import { expect, it } from 'vitest';
import {
  createPaperLocationExtractor,
  LocationAttachment,
  isJudgeableLocation,
  maskLocationBoilerplate,
} from '../src/paper-locations.js';
import { GazetteerPlace, LocationGazetteer } from '../src/location-gazetteer.js';
import { OParlFile } from '../src/types/index.js';

const street = (name: string): GazetteerPlace => ({
  id: name,
  name,
  source: 'fixture',
  kind: 'street',
  precision: 'representative',
  geometry: { type: 'Point', coordinates: [8.4, 49] },
});
const catalogue: LocationGazetteer = {
  version: 2,
  sources: {},
  places: [
    street('Esslinger Straße'),
    street('Bismarckstraße'),
    street('Lindenplatz'),
    street('Fettweisstraße'),
    { ...street('Heinz-Barth-Schule'), kind: 'school', precision: 'site' },
    { ...street('Waldenserschule'), kind: 'school', precision: 'site' },
    {
      id: 'address',
      name: 'Esslinger Straße 2',
      kind: 'address',
      source: 'fixture',
      precision: 'address',
      address: { street: 'Esslinger Straße', houseNumber: '2' },
      geometry: { type: 'Point', coordinates: [8.41, 49] },
    },
  ],
};
const extract = createPaperLocationExtractor(catalogue);
const paper = (name: string, paperType = 'Beschlussvorlage') => ({
  id: 'https://ris/1',
  name,
  paperType,
});
function attachment(text: string, name = 'Beschlussvorlage', current = true): LocationAttachment {
  return { file: { id: 'https://ris/files/1', name } as OParlFile, text, current };
}

it('finds a body-only site address, preserving exact original evidence offsets', () => {
  const text =
    'Kurzfassung\nEinrichtung einer Jugendverkehrsschule auf der Gemarkung Wettersbach, Esslinger Str. 2, 76228 Karlsruhe.';
  const result = extract(paper('Stationäre Jugendverkehrsschule für die Höhenstadtteile'), [
    attachment(text),
  ]);
  const location = result.locations.find(({ resolution }) => resolution === 'address')!;
  expect(location.relevance).toBe('primary');
  const evidence = location.evidence[0];
  expect(text.slice(evidence.start, evidence.end)).toBe(evidence.text);
});

it('does not promote minutes, stale extraction, supporting comparisons or foreign addresses', () => {
  const result = extract(paper('Verwaltungsvorlage'), [
    attachment('Umbau Esslinger Straße 2', 'Protokoll GR'),
    attachment('Umbau Esslinger Straße 2', 'Informationsvorlage', false),
    {
      ...attachment('Zum Vergleich Umbau Esslinger Straße 2 in 69115 Heidelberg.'),
      file: { id: 'https://ris/files/2', name: 'Beschlussvorlage' } as OParlFile,
    },
    {
      ...attachment('Umbau Bismarckstraße', 'Anlage Stadtvergleich'),
      file: { id: 'https://ris/files/3', name: 'Anlage Stadtvergleich' } as OParlFile,
    },
  ]);
  expect(result.locations.every(({ relevance }) => relevance !== 'primary')).toBe(true);
  expect(result.skippedFiles.map(({ reason }) => reason)).toEqual([
    'meeting-record',
    'stale-or-missing-text',
  ]);
  expect(result.locations.some(({ relevance }) => relevance === 'excluded')).toBe(true);
});

it('keeps consulted bodies and office headers out without changing original offsets', () => {
  const text =
    'Dienststelle: Heinz-Barth-Schule\nGremien Termin TOP Ö / N Zuständigkeit\nHeinz-Barth-Schule 01.01.2026 2 Ö Anhörung\nKurzfassung\nUmbau Esslinger Straße 2';
  const masked = maskLocationBoilerplate(text);
  expect(masked.length).toBe(text.length);
  expect(masked).not.toContain('Heinz-Barth-Schule');
  expect(masked.indexOf('Esslinger Straße')).toBe(text.indexOf('Esslinger Straße'));
});

it('uses an explicit affected-site annex without treating next-row numbers as addresses', () => {
  const result = extract(paper('Rückbau von Spielanlagen'), [
    attachment('Rückbau der in Anlage 1 genannten Spielanlagen.'),
    {
      ...attachment('Lindenplatz\n2 nächste Zeile\nFettweisstraße', 'Anlage Rückbau Übersicht'),
      file: { id: 'https://ris/files/2', name: 'Anlage Rückbau Übersicht' } as OParlFile,
    },
  ]);
  const location = result.locations.find(({ name }) => name === 'Lindenplatz')!;
  expect(location.evidence[0].source).toBe('target-list');
  expect(location.relevance).toBe('primary');
  expect(location.scope).toBe('place');
});

it('retains PDF dehyphenation with exact raw offsets and preserves school affiliation roles', () => {
  const title =
    'Heinz-Barth-Schule Wettersbach: Aufhebung der Außenstelle am Standort Waldenserschule Palmbach';
  const text =
    'Aufhebung der Außenstelle der Heinz-Barth-Schule am Standort Wal-\ndenserschule Palmbach.';
  const result = extract(paper(title), [attachment(text)]);
  expect(result.locations.find(({ name }) => name === 'Heinz-Barth-Schule')!.relevance).toBe(
    'mentioned',
  );
  const site = result.locations.find(({ name }) => name === 'Waldenserschule')!;
  expect(site.relevance).toBe('primary');
  const evidence = site.evidence.find(({ source }) => source === 'substantive')!;
  expect(evidence.text).toBe('Wal-\ndenserschule');
  expect(text.slice(evidence.start, evidence.end)).toBe(evidence.text);
});

it('uses original text to repair a misspelled title without fuzzy geocoding it', () => {
  const result = extract(paper('Verkauf Bismarkstraße 24'), [
    attachment('Verkauf der Liegenschaft Bismarckstraße 24.'),
  ]);
  expect(result.locations.find(({ name }) => name === 'Bismarkstraße 24')!.resolution).toBe(
    'unresolved',
  );
  expect(result.locations.find(({ name }) => name === 'Bismarckstraße 24')!.placeIds).toEqual([
    'Bismarckstraße',
  ]);
});

it('does not promote an appointment, a historical museum reference or an action substring', () => {
  expect(
    extract(paper('Umbesetzung Mitglieder im Sanierungsbeirat'), [
      attachment('Sanierungsbeirat: Heinz-Barth-Schule entsendet eine Vertreterin.'),
    ]).locations[0].relevance,
  ).toBe('mentioned');
  expect(
    extract(paper('Bibliothek'), [
      attachment('Die Einrichtung in der Heinz-Barth-Schule ist seit 1993 unverändert geblieben.'),
    ]).locations[0].relevance,
  ).toBe('mentioned');
  expect(
    extract(paper('Arbeitsverfahren'), [
      attachment('Wenn die Dringlichkeit den Esslinger Straße ausschließt, wird gefaxt.'),
    ]).locations[0].relevance,
  ).toBe('mentioned');
});

it('does not confuse a police-station qualifier with a railway station', () => {
  const find = createPaperLocationExtractor({
    ...catalogue,
    places: [{ ...street('Karlsruhe-Durlach'), kind: 'transit', precision: 'site' }],
  });
  const result = find(paper('Kriminalstatistik des Polizeireviers Karlsruhe-Durlach'), []);
  expect(result.locations[0].relevance).toBe('excluded');
});

it('does not read Begründung, Einrichtungen, Öffnungszeiten or schließlich as local action', () => {
  for (const text of [
    'Begründung:\nDer Verkehr in der Bismarckstraße nimmt zu.',
    'Geliefert wird an die Einrichtungen Bismarckstraße und Lindenplatz.',
    'Erweiterte Öffnungszeiten an der Fettweisstraße bleiben bestehen.',
    'Die Fettweisstraße ist schließlich gut erreichbar.',
    'Die Bismarckstraße liegt im Sanierungsgebiet Durlach.',
  ])
    expect(
      extract(paper('Verwaltungsvorlage'), [attachment(text)]).locations.map(
        ({ relevance }) => relevance,
      ),
    ).not.toContain('primary');
  for (const text of [
    'Die Begrünung der Bismarckstraße ist vorgesehen.',
    'Die Schließung der Station Fettweisstraße wird empfohlen.',
    'Die Öffnung des Lindenplatz für den Radverkehr.',
  ])
    expect(extract(paper('Verwaltungsvorlage'), [attachment(text)]).locations[0].relevance).toBe(
      'primary',
    );
});

it('displays a name hyphenated across a line break before a capital without the break', () => {
  const result = extract(paper('Vergabe'), [
    attachment('Neubau der Heinz-\nBarth-Schule wird geplant.'),
  ]);
  const location = result.locations.find(({ placeIds }) =>
    placeIds.includes('Heinz-Barth-Schule'),
  )!;
  expect(location.name).toBe('Heinz-Barth-Schule');
  expect(location.evidence[0].text).toBe('Heinz-\nBarth-Schule');
});

it("treats places in a faction's own motion text as primary, but not in the reply", () => {
  const text = 'Begründung: An der Zufahrt Bismarckstraße fehlt ein Hinweisschild.';
  const motion = extract(paper('Beschilderung verbessern', 'Antrag'), [
    attachment(text, 'Antrag CDU_2'),
  ]);
  expect(motion.locations[0]).toMatchObject({ name: 'Bismarckstraße', relevance: 'primary' });
  expect(motion.locations[0].evidence[0].source).toBe('motion');
  const reply = extract(paper('Beschilderung verbessern', 'Antrag'), [
    attachment(text, 'Stellungnahme Antrag'),
  ]);
  expect(reply.locations[0].relevance).toBe('mentioned');
  // An administration paper's file named like a motion is still not a motion.
  expect(
    extract(paper('Beschilderung', 'Beschlussvorlage'), [attachment(text, 'Antrag')]).locations[0]
      .relevance,
  ).toBe('mentioned');
});

const file = (id: number, name: string, text: string): LocationAttachment => ({
  file: { id: `https://ris/files/${id}`, name } as OParlFile,
  text,
  current: true,
});
const judgeableNames = (result: ReturnType<typeof extract>) =>
  result.locations.filter(isJudgeableLocation).map(({ name }) => name);

it('keeps an annex the own document never points into away from the model', () => {
  const result = extract(paper('Vergabe Elektroinstallation'), [
    file(1, 'Beschlussvorlage', 'Umbau der Ladeinfrastruktur in der Bismarckstraße.'),
    file(2, 'Anlage 1', 'Firma Muster, Fettweisstraße, Karlsruhe.'),
  ]);
  expect(judgeableNames(result)).toEqual(['Bismarckstraße']);
  // Still extracted, for the audit, with its source saying why it is not sent.
  expect(result.locations.find(({ name }) => name === 'Fettweisstraße')?.sources).toEqual([
    'background',
  ]);
});

it('sends an annex the own document refers to for its content', () => {
  for (const reference of [
    'Die Maßnahmen sind in der Anlage 1 aufgeführt.',
    'Eine Übersicht der Standorte ist angehängt (Anlage 3).',
    'Gesamtkosten siehe Anlage.',
  ]) {
    const result = extract(paper('Verwendung der Fördermittel'), [
      file(1, 'Beschlussvorlage', reference),
      file(2, 'Anlage 1_Maßnahmen', 'Sanierung Heinz-Barth-Schule, Neubau Waldenserschule.'),
    ]);
    expect(judgeableNames(result).sort()).toEqual(['Heinz-Barth-Schule', 'Waldenserschule']);
  }
});

it('does not take the closing attachment list or a PV-Anlage for a reference', () => {
  const result = extract(paper('Vergabe'), [
    file(1, 'Beschlussvorlage', 'Bau einer PV-Anlage. Anlagen Anlage 1: Lageplan'),
    file(2, 'Anlage 1: Lageplan', 'Lindenplatz'),
  ]);
  expect(judgeableNames(result)).toEqual([]);
});

it('treats unlabelled files as the own document when none is recognised', () => {
  const result = extract(paper('Trägerwechsel'), [
    file(1, 'Offenlage_MRZ', 'Der Verein zieht in die Bismarckstraße.'),
    file(2, 'Anlage Finanzplan', 'Lindenplatz'),
  ]);
  expect(judgeableNames(result)).toEqual(['Bismarckstraße']);
});

it('reads an Änderungs-/Ergänzungsantrag as the motion itself', () => {
  const result = extract(paper('Rückbau von Spielanlagen', 'Antrag'), [
    file(1, 'Änderungs-/Ergänzungsantrag', 'Der Spielplatz am Lindenplatz bleibt erhalten.'),
  ]);
  expect(result.locations[0]).toMatchObject({ name: 'Lindenplatz', sources: ['motion'] });
});

it('rejects generic POI names but keeps a qualified Forum name', () => {
  const extractPOIs = createPaperLocationExtractor({
    ...catalogue,
    places: ['Forum', 'Mensa', 'Pavillon', 'Forum St. Stephan'].map((name) => ({
      ...street(name),
      kind: 'building',
    })),
  });
  for (const title of [
    'Druckkostenzuschuss an Forum Ludwig Marum',
    'Resolution für das Forum Recht',
    'Mensa am Schulzentrum Neureut',
    'Mensa des Markgrafen-Gymnasiums',
    'Festival-Pavillon',
  ]) {
    expect(extractPOIs(paper(title), []).locations.filter(isJudgeableLocation)).toEqual([]);
  }
  expect(
    extractPOIs(paper('Aufstockung'), [
      attachment('Ein eingeschossiger Pavillon'),
    ]).locations.filter(isJudgeableLocation),
  ).toEqual([]);
  expect(extractPOIs(paper('Umbau Forum St. Stephan'), []).locations.map((l) => l.name)).toEqual([
    'Forum St. Stephan',
  ]);
});

it('rejects institution types and numbered parts, by name or by alias', () => {
  const places = [
    { ...street('Realschule Rüppurr'), aliases: ['Realschule'] },
    { ...street('Grund- und Hauptschule Daxlanden'), aliases: ['Grund- und Hauptschule'] },
    ...['Wochenmarkt', 'Gemeindezentrum', 'Feld 6', 'Halle 1', 'Haus R', 'Wochenmarkt Durlach'].map(
      street,
    ),
  ].map((place) => ({ ...place, kind: 'building' as const }));
  const extractPOIs = createPaperLocationExtractor({ ...catalogue, places });
  const names = (title: string) =>
    extractPOIs(paper(title), [])
      .locations.filter(isJudgeableLocation)
      .map(({ name }) => name);
  for (const title of [
    'Grötzinger Wochenmarkt',
    'Einrichtung einer Realschule in Grötzingen',
    'Schulhof der Drais-Realschule',
    'Sanierung Grund- und Hauptschule Beiertheim',
    'Fortbestand ev. Gemeindezentrum Wolfartsweier',
    'Skulptur für Feld 6 auf dem Friedhof',
    'Alter Schlachthof: Ausbau Halle 1',
  ])
    expect(names(title)).toEqual([]);
  expect(names('Realschule Rüppurr')).toEqual(['Realschule Rüppurr']);
  expect(names('Grund- und Hauptschule Daxlanden')).toEqual(['Grund- und Hauptschule Daxlanden']);
  expect(names('Wochenmarkt Durlach')).toEqual(['Wochenmarkt Durlach']);
  expect(names('Haus R von Vidia')).toEqual(['Haus R']);
});
