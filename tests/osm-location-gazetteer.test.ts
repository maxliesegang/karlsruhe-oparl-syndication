import { expect, it } from 'vitest';
import {
  buildOsmLocationGazetteer,
  OsmElement,
  OsmLocationSnapshot,
} from '../src/osm-location-gazetteer.js';
import { createLocationCandidateExtractor } from '../src/paper-location-candidates.js';

let nextId = 1;
function way(name: string, from: [number, number], to: [number, number]): OsmElement {
  return {
    type: 'way',
    id: nextId++,
    tags: { highway: 'residential', name },
    geometry: [
      { lat: from[1], lon: from[0] },
      { lat: to[1], lon: to[0] },
    ],
  };
}
function poi(tags: Record<string, string>, lon = 8.4, lat = 49): OsmElement {
  return { type: 'node', id: nextId++, lat, lon, tags };
}
function build(parts: Partial<OsmLocationSnapshot>) {
  return buildOsmLocationGazetteer({
    retrievedOn: '2026-10-30',
    osmBase: { streets: '', addresses: '', pois: '' },
    streets: [],
    addresses: [],
    pois: [],
    ...parts,
  });
}

it('joins the segments of one street and keeps equal names in distant Stadtteile apart', () => {
  const { places } = build({
    streets: [
      way('Hauptstraße', [8.4, 49], [8.401, 49]),
      way('Hauptstraße', [8.401, 49], [8.402, 49]),
      way('Hauptstraße', [8.5, 48.95], [8.501, 48.95]),
    ],
  });
  expect(places.map(({ geometry }) => geometry.type)).toEqual(['MultiLineString', 'LineString']);
  expect(
    createLocationCandidateExtractor({ version: 3, sources: {}, places })('Hauptstraße')[0],
  ).toMatchObject({ resolution: 'ambiguous' });
});

it('collapses an address mapped twice nearby and splits `;` house numbers', () => {
  const address = (lon: number) =>
    poi({ 'addr:street': 'Kaiserallee', 'addr:housenumber': '4;6' }, lon);
  const { places } = build({ addresses: [address(8.4), address(8.4001)] });
  expect(places.map(({ name, sourceIds }) => [name, sourceIds?.length])).toEqual([
    ['Kaiserallee 4', 2],
    ['Kaiserallee 6', 2],
  ]);
});

it('leaves out memorials, containers, the city itself, regions and street-named stops', () => {
  const { places } = build({
    streets: [way('Tulpenstraße', [8.4, 49], [8.401, 49])],
    pois: [
      poi({ name: 'Rolf Ludwig Maas', historic: 'memorial', memorial: 'stolperstein' }),
      poi({ name: 'Altglas Rheinstraße', amenity: 'recycling' }),
      poi({ name: 'Wertstoffstation Schäferstraße', amenity: 'recycling' }),
      poi({ name: 'Stadt Karlsruhe', office: 'government' }),
      poi({ name: 'Oberrhein', natural: 'water' }),
      poi({ name: 'Tulpenstraße', railway: 'halt' }),
      poi({ name: 'Südlich der Stuttgarter Straße', landuse: 'construction' }),
      poi({ name: 'Öffentlicher Bücherschrank', amenity: 'public_bookcase' }),
      poi({ name: 'Gartenbauamt', office: 'government' }),
      poi({ name: 'gegenüber', amenity: 'arts_centre' }),
    ],
  });
  expect(places.filter(({ kind }) => kind !== 'street').map(({ name }) => name)).toEqual([
    'Wertstoffstation Schäferstraße',
  ]);
});

it('drops a name used for many unrelated sites as a category', () => {
  const { places } = build({
    pois: [0, 1, 2, 3].map((index) =>
      poi({ name: 'Bolzplatz', leisure: 'pitch' }, 8.3 + index / 10),
    ),
  });
  expect(places).toEqual([]);
});

it('writes a district station as papers do and adds the spellings papers use', () => {
  const { places } = build({
    pois: [
      poi({ name: 'Karlsruhe-Durlach', railway: 'station' }),
      poi({ name: 'Stadtteilfriedhof Grötzingen', landuse: 'cemetery' }, 8.5),
      poi({ name: 'Kleingartenanlage Beunsee', landuse: 'allotments' }, 8.45),
      poi({ name: 'Städtisches Klinikum Karlsruhe', amenity: 'hospital' }, 8.35),
    ],
  });
  expect(places.map(({ name, aliases }) => [name, aliases ?? []])).toEqual([
    ['Bahnhof Durlach', []],
    ['Stadtteilfriedhof Grötzingen', ['Friedhof Grötzingen']],
    ['Kleingartenanlage Beunsee', ['KGA Beunsee']],
    ['Städtisches Klinikum Karlsruhe', ['Städtisches Klinikum']],
  ]);
});
