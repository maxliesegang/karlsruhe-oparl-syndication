import { describe, expect, it } from 'vitest';
import { createLocationCandidateExtractor } from '../src/paper-location-candidates.js';
import { GazetteerPlace, LocationGazetteer } from '../src/location-gazetteer.js';

function place(name: string, id = name): GazetteerPlace {
  return {
    id,
    name,
    kind: 'street',
    source: 'fixture',
    geometry: {
      type: 'LineString',
      coordinates: [
        [8.4, 49],
        [8.41, 49],
      ],
    },
  };
}
function extractor(places: GazetteerPlace[]) {
  const gazetteer: LocationGazetteer = { version: 1, sources: {}, places };
  return createLocationCandidateExtractor(gazetteer);
}

describe('title-first location candidates', () => {
  const extract = extractor(
    [
      'Nürnberger Straße',
      'Kriegsstraße',
      'Eisenbahnstraße',
      'Oberausstraße',
      'Wißmannstraße',
      'Reinhold-Frank-Straße',
    ].map((name) => place(name)),
  );

  it('retains exact evidence and treats a house number as unresolved at address precision', () => {
    const title = 'Dammerstock Aufstockung Nürnberger Straße 5a';
    const [candidate] = extract(title);
    expect(candidate).toMatchObject({
      text: 'Nürnberger Straße',
      address: '5a',
      scope: 'address',
      resolution: 'street-only',
    });
    expect(title.slice(candidate.start, candidate.end)).toBe(candidate.text);
    expect(candidate).not.toHaveProperty('coordinates');
  });

  it('supports spelling variants and abbreviations without changing offsets', () => {
    const title = 'Bauvorhaben Wißmannstr. 2 / Wissmannstrasse 4';
    expect(
      extract(title).map(({ text, placeIds, address }) => ({ text, placeIds, address })),
    ).toEqual([
      { text: 'Wißmannstr.', placeIds: ['Wißmannstraße'], address: '2' },
      { text: 'Wissmannstrasse', placeIds: ['Wißmannstraße'], address: '4' },
    ]);
  });

  it('does not swallow a postal code or interpret a year as a house number', () => {
    expect(extract('Kriegsstraße 15, 76133 Karlsruhe')[0].address).toBe('15');
    expect(extract('Kriegsstraße 15, 762')[0].address).toBe('15');
    expect(extract('Kriegsstraße\t18,54 Anlieferungen')[0].address).toBeUndefined();
    expect(extract('Kriegsstraße 18.54')[0].address).toBeUndefined();
    expect(extract('Umbau Kriegsstraße 2026')[0].address).toBeUndefined();
    expect(extract('Kriegsstraße 29+31+35')[0].address).toBe('29+31+35');
    expect(
      extractor([{ ...place('Marktplatz'), kind: 'square' }])('Marktplatz 4')[0],
    ).toMatchObject({ scope: 'address', resolution: 'street-only' });
  });

  it('keeps a junction at street precision instead of inventing a point', () => {
    const candidates = extract('Verkehrsknotenplanung Eisenbahnstraße / Oberausstraße');
    expect(candidates).toHaveLength(2);
    expect(
      candidates.every(
        ({ scope, resolution }) => scope === 'junction' && resolution === 'street-only',
      ),
    ).toBe(true);
    expect(extract('Umbau Kreuzung Kriegs-/Brauer-/Reinhold-Frank-Straße')[0]).toMatchObject({
      scope: 'junction',
      resolution: 'street-only',
    });
  });

  it('preserves unknown new names for review', () => {
    expect(extract('Benennung Familie-Reinhardt-Platz')[0]).toMatchObject({
      text: 'Familie-Reinhardt-Platz',
      resolution: 'unresolved',
      placeIds: [],
    });
    expect(extract('Walther-Bensemann-Ring')[0].text).toBe('Walther-Bensemann-Ring');
    expect(extract('Konrad-Zuse-Straße im Technologiepark')[0].text).toBe('Konrad-Zuse-Straße');
    expect(extract('Konzeptbeschluss Vogesenschule')[0].kind).toBe('school');
  });

  it('does not mistake generic types or English -ring words for places', () => {
    expect(
      extract(
        'Namensrechte Sponsoring; Monitoring; Bildungsmonitoring; Carsharing; Radweg und Parkplatz; Übergang Schule - Beruf; Gemeinschaftsschule',
      ),
    ).toEqual([]);
  });

  it('uses unicode boundaries and longest-first names', () => {
    const find = extractor([place('Am Bahnhof'), place('Am Bahnhof Süd')]);
    expect(find('Am Bahnhof Süd')[0].placeIds).toEqual(['Am Bahnhof Süd']);
    expect(find('ÖAm Bahnhof Süd')).toEqual([]);
    expect(find('Am BahnhofSüd')).toEqual([]);
  });

  it('retains alias collisions rather than silently choosing a place', () => {
    const find = extractor([
      { ...place('Schule West', 'a'), aliases: ['Westschule'] },
      { ...place('Schule Ost', 'b'), aliases: ['Westschule'] },
    ]);
    expect(find('Erweiterung Westschule')[0]).toMatchObject({
      resolution: 'ambiguous',
      placeIds: ['a', 'b'],
    });
    expect(
      extractor([place('Kriegsstraße'), place('Kriegsstraße')])('Kriegsstraße')[0].resolution,
    ).toBe('named-feature');
  });

  it('does not imply the whole street is affected when a section is named', () => {
    expect(extract('östliche Kriegsstraße')[0].issues.join(' ')).toContain('Partial extent');
    expect(
      extract('Anpassungen am nördlichen Geh- und Radweg der Kriegsstraße')[0].issues.join(' '),
    ).toContain('Partial extent');
  });

  it('is repeatable across calls and retains all named sites', () => {
    const title = 'Nürnberger Straße und Eisenbahnstraße';
    expect(extract(title)).toHaveLength(2);
    expect(extract(title)).toEqual(extract(title));
  });

  it('handles inflected site names and structural PDF line breaks', () => {
    const find = extractor([place('Alter Schlachthof'), place('Heinz-Barth-Schule')]);
    expect(find('am Alten Schlachthof')[0].placeIds).toEqual(['Alter Schlachthof']);
    expect(find('Heinz-Barth-\nSchule')[0].placeIds).toEqual(['Heinz-Barth-Schule']);
  });
});

describe('spelling details found in the 2026 review sample', () => {
  const extract = extractor([place('Alte Weingartener Straße'), place('Lammstraße')]);
  it('matches an `Alte …` name in its inflected form', () => {
    expect(extract('an der Alten Weingartener Straße')[0]).toMatchObject({
      text: 'Alten Weingartener Straße',
    });
  });
  it('does not read an abbreviation after a house number as its letter suffix', () => {
    expect(extract('Lammstraße 9 z.B. als Büro')[0].address).toBe('9');
    expect(extract('Lammstraße 9 a')[0].address).toBe('9 a');
  });
});
