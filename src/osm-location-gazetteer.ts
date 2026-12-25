import { createHash } from 'node:crypto';
import { canonicalStringify } from './docs-files.js';
import { listDistricts } from './karlsruhe-districts.js';
import { GazetteerPlace, LocationGazetteer, LocationKind, Position } from './location-gazetteer.js';

export const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
export const LOCATION_GAZETTEER_VERSION = 3;

/** The Stadtkreis, not the Landkreis of the same name. */
export const CITY_AREA =
  'area["boundary"="administrative"]["name"="Karlsruhe"]["admin_level"="6"]->.city;';

/**
 * Only civic destinations and the areas council papers are about. Shops, bus stops,
 * memorials and car parks are left out on purpose: a broad dictionary turns every
 * passing name into a supposed project site, and OSM names 460 memorials after the
 * person they commemorate.
 */
export const OVERPASS_QUERIES = {
  streets: `${CITY_AREA}way["highway"]["name"]["highway"!~"^(platform|corridor|steps|elevator)$"](area.city);out tags geom qt;`,
  addresses: `${CITY_AREA}nwr["addr:housenumber"]["addr:street"](area.city);out tags center qt;`,
  pois: `${CITY_AREA}(
nwr["name"]["amenity"~"^(school|kindergarten|childcare|college|university|hospital|clinic|library|townhall|community_centre|social_facility|theatre|arts_centre|cinema|concert_hall|fire_station|police|recycling|swimming_pool|music_school|courthouse|prison|public_building|events_venue|conference_centre|exhibition_centre|nursing_home|youth_centre|marketplace)$"](area.city);
nwr["name"]["leisure"~"^(park|playground|sports_centre|stadium|swimming_pool|garden|nature_reserve|ice_rink|water_park|sports_hall|pitch)$"](area.city);
nwr["name"]["landuse"~"^(cemetery|allotments|industrial|commercial|brownfield|construction|recreation_ground|port)$"](area.city);
nwr["name"]["tourism"~"^(museum|attraction|zoo|gallery)$"](area.city);
nwr["name"]["railway"~"^(station|halt)$"](area.city);
nwr["name"]["historic"~"^(building|castle|monument|technical_monument|city_gate|church|manor|palace|ruins|yes)$"](area.city);
nwr["name"]["place"~"^(square|quarter|neighbourhood|locality|plot)$"](area.city);
nwr["name"]["natural"~"^(water|wood)$"](area.city);
nwr["name"]["waterway"~"^(river|stream|canal)$"](area.city);
nwr["name"]["office"="government"](area.city);
nwr["name"]["building"~"^(public|civic|government|school|hospital|train_station|stadium|sports_hall|kindergarten)$"](area.city);
nwr["name"]["man_made"~"^(works|wastewater_plant)$"](area.city);
nwr["name"]["power"="plant"](area.city);
nwr["name"]["harbour"](area.city);
);out tags center qt;`,
} as const;

export interface OsmElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  geometry?: Array<{ lat: number; lon: number } | null>;
  tags?: Record<string, string>;
}
export interface OsmLocationSnapshot {
  retrievedOn: string;
  /** Overpass `timestamp_osm_base` of each query, so a refresh names its OSM state. */
  osmBase: Record<keyof typeof OVERPASS_QUERIES, string>;
  streets: OsmElement[];
  addresses: OsmElement[];
  pois: OsmElement[];
}

type Precision = NonNullable<GazetteerPlace['precision']>;

const CIVIC_AMENITIES = new Set([
  'kindergarten',
  'childcare',
  'hospital',
  'clinic',
  'library',
  'townhall',
  'community_centre',
  'social_facility',
  'theatre',
  'arts_centre',
  'cinema',
  'concert_hall',
  'fire_station',
  'police',
  'recycling',
  'swimming_pool',
  'courthouse',
  'prison',
  'public_building',
  'events_venue',
  'conference_centre',
  'exhibition_centre',
  'nursing_home',
  'youth_centre',
  'marketplace',
]);
const BUILDING_HISTORIC =
  /^(?:building|castle|monument|technical_monument|city_gate|church|manor|palace|ruins|yes)$/;

/**
 * Kind and precision of a POI, or undefined to leave it out. Mirrors
 * `OVERPASS_QUERIES.pois` so a snapshot from a broader query is filtered the same
 * way. `rank` decides which mapping of one site names its kind.
 */
function classifyPoi(
  tags: Record<string, string>,
): { kind: LocationKind; precision: Precision; rank: number } | undefined {
  const { amenity = '', leisure = '', landuse = '', railway = '', historic = '' } = tags;
  const name = tags.name ?? '';
  // Stolpersteine carry a person's name; memorials are never the site of a decision.
  if (tags.memorial || historic === 'memorial' || tags.access === 'private') return undefined;
  if (amenity === 'recycling' && !/Wertstoff|Recycling|Schadstoff/i.test(name)) return undefined;
  if (/^(?:school|college|university|music_school)$/.test(amenity) || tags.building === 'school')
    return { kind: 'school', precision: 'site', rank: 0 };
  if (/^(?:station|halt)$/.test(railway) || tags.building === 'train_station')
    return { kind: 'transit', precision: 'site', rank: 1 };
  if (
    CIVIC_AMENITIES.has(amenity) ||
    /^(?:museum|attraction|zoo|gallery)$/.test(tags.tourism ?? '') ||
    BUILDING_HISTORIC.test(historic) ||
    tags.office === 'government' ||
    /^(?:public|civic|government|hospital|kindergarten)$/.test(tags.building ?? '')
  )
    return { kind: 'building', precision: 'site', rank: 2 };
  if (tags.place === 'square') return { kind: 'square', precision: 'site', rank: 3 };
  if (
    /^(?:playground|pitch|sports_centre|stadium|swimming_pool|sports_hall|ice_rink|water_park)$/.test(
      leisure,
    ) ||
    /^(?:stadium|sports_hall)$/.test(tags.building ?? '')
  )
    return { kind: 'place', precision: 'site', rank: 4 };
  if (/^(?:park|garden)$/.test(leisure) || /^(?:cemetery|recreation_ground)$/.test(landuse))
    return { kind: 'park', precision: 'site', rank: 5 };
  if (landuse === 'allotments') return { kind: 'place', precision: 'site', rank: 6 };
  if (/^(?:river|stream|canal)$/.test(tags.waterway ?? '') || tags.natural === 'water')
    return { kind: 'water', precision: 'representative', rank: 8 };
  if (tags.natural === 'wood' || leisure === 'nature_reserve')
    return { kind: 'park', precision: 'representative', rank: 8 };
  if (
    /^(?:industrial|commercial|brownfield|construction|port)$/.test(landuse) ||
    /^(?:quarter|neighbourhood|locality|plot)$/.test(tags.place ?? '') ||
    /^(?:works|wastewater_plant)$/.test(tags.man_made ?? '') ||
    tags.power === 'plant' ||
    tags.harbour
  )
    return { kind: 'place', precision: 'representative', rank: 7 };
  return undefined;
}

/** Spellings a paper uses for a catalogue name. */
function findAliases(name: string): string[] {
  const aliases = new Set<string>();
  const schoolName = /^(.*?(?:[Ss]chule|[Gg]ymnasium))\b/.exec(name)?.[1];
  if (schoolName && schoolName !== name) aliases.add(schoolName);
  const cemetery = /^Stadtteilfriedhof\s+(.+)$/.exec(name)?.[1];
  if (cemetery) aliases.add(`Friedhof ${cemetery}`);
  const allotment = /^(?:Kleingartenanlage|Kleingartenverein)\s+(.+)$/.exec(name)?.[1];
  if (allotment) aliases.add(`KGA ${allotment}`);
  // `Städtisches Klinikum Karlsruhe` → `Städtisches Klinikum`; a one-word stem is too generic.
  const local = /^(.+?)\s+Karlsruhe$/.exec(name)?.[1];
  if (local && /\s/.test(local)) aliases.add(local);
  const station = /^Karlsruhe[- ](.+)$/.exec(name)?.[1];
  if (station) aliases.add(`Bahnhof ${station}`);
  aliases.delete(name);
  return [...aliases].sort();
}

function round(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}
function pointOf(element: OsmElement): Position | undefined {
  const lat = element.lat ?? element.center?.lat;
  const lon = element.lon ?? element.center?.lon;
  return lat === undefined || lon === undefined ? undefined : [round(lon), round(lat)];
}
/** Equirectangular metres; ample at city scale. */
function distance([lon1, lat1]: Position, [lon2, lat2]: Position): number {
  const x = (lon2 - lon1) * Math.cos(((lat1 + lat2) / 2) * (Math.PI / 180));
  return Math.hypot(x, lat2 - lat1) * 111_320;
}
function normalize(name: string): string {
  return name.normalize('NFC').toLocaleLowerCase('de').replace(/\s+/g, ' ').trim();
}

/** Single-link clusters of items whose points lie within `radius` metres of each other. */
function cluster<T>(items: T[], points: (item: T) => Position[], radius: number): T[][] {
  const parent = items.map((_, index) => index);
  const find = (index: number): number =>
    parent[index] === index ? index : (parent[index] = find(parent[index]));
  for (let a = 0; a < items.length; a++)
    for (let b = a + 1; b < items.length; b++)
      if (
        find(a) !== find(b) &&
        points(items[a]).some((p) => points(items[b]).some((q) => distance(p, q) <= radius))
      )
        parent[find(b)] = find(a);
  const groups = new Map<number, T[]>();
  items.forEach((item, index) =>
    groups.set(find(index), [...(groups.get(find(index)) ?? []), item]),
  );
  return [...groups.values()];
}

const elementId = (element: OsmElement) => `${element.type}/${element.id}`;
const byElementId = (a: OsmElement, b: OsmElement) =>
  a.type.localeCompare(b.type, 'en') || a.id - b.id;

/**
 * Names of the city itself or of a whole region. `Stadt Karlsruhe` is an office POI
 * that matched 843 paper titles; `Oberrhein` is a region far larger than any site.
 */
const NOT_A_SITE = /^(?:(?:Stadt|Landkreis|Region|Regierungsbezirk)\s+Karlsruhe|Oberrhein)$/i;
/**
 * Departments (`Gartenbauamt`, `Schul- und Sportamt`) sign every paper they write, so
 * their office POI would match the letterhead of hundreds of papers. A name that
 * starts in lower case (`gegenüber`) is an ordinary word.
 */
const DEPARTMENT_OR_WORD = /(?:amt|Dezernat|[Bb]ehörde)\b|^\p{Ll}/u;

/**
 * A named thing that recurs in this many unrelated places is a category, not a
 * site: `Spielplatz`, `Bolzplatz`, `Kleingartengebiet`.
 */
const GENERIC_CLUSTER_COUNT = 4;

export function buildOsmLocationGazetteer(snapshot: OsmLocationSnapshot): LocationGazetteer {
  const places: GazetteerPlace[] = [];
  const districtNames = new Set(
    [...listDistricts(), 'Wettersbach', 'Karlsruhe'].map((name) => normalize(name)),
  );

  // Streets: one place per spatially connected run of equally named ways. Equal
  // names in different Stadtteile (`Hauptstraße`) stay separate places, which the
  // extractor then reports as ambiguous instead of picking one.
  const waysByName = new Map<string, OsmElement[]>();
  for (const way of snapshot.streets) {
    const name = way.tags?.name?.trim();
    const line = (way.geometry ?? []).filter((point) => point !== null);
    // `Weg 3`, `Straße 1`: numbered field tracks, not names a paper would use.
    if (!name || line.length < 2 || /^(?:Weg|Straße|Gasse|Pfad)\s*\d+[a-z]?$/i.test(name)) continue;
    waysByName.set(name, [...(waysByName.get(name) ?? []), way]);
  }
  for (const [name, ways] of waysByName) {
    const lines = new Map(
      ways.map((way) => [
        way,
        way
          .geometry!.filter((point) => point !== null)
          .map(({ lat, lon }) => [round(lon), round(lat)] as Position),
      ]),
    );
    const ends = (way: OsmElement) => {
      const line = lines.get(way)!;
      return [line[0], line[Math.floor(line.length / 2)], line.at(-1)!];
    };
    for (const group of cluster(ways.sort(byElementId), ends, 250)) {
      group.sort(byElementId);
      places.push({
        id: `osm:street:${elementId(group[0])}`,
        name,
        kind: /platz$/i.test(name) ? 'square' : 'street',
        source: 'osm',
        precision: 'extent',
        sourceIds: group.map(elementId),
        geometry: {
          type: group.length === 1 ? 'LineString' : 'MultiLineString',
          coordinates:
            group.length === 1 ? lines.get(group[0])! : group.map((way) => lines.get(way)!),
        },
      });
    }
  }

  // Addresses: OSM often maps one address twice (entrance node and building), so
  // nearby duplicates collapse; distant ones stay explicit alternatives.
  const addressesByKey = new Map<
    string,
    Array<{ element: OsmElement; point: Position; street: string; houseNumber: string }>
  >();
  for (const element of snapshot.addresses) {
    const point = pointOf(element);
    const street = element.tags?.['addr:street']?.trim();
    if (!point || !street) continue;
    for (const houseNumber of (element.tags?.['addr:housenumber'] ?? '').split(/[;,]/)) {
      const number = houseNumber.trim();
      if (!/^\d/.test(number)) continue;
      const key = `${normalize(street)}|${number.replace(/\s/g, '').toLocaleLowerCase('de')}`;
      addressesByKey.set(key, [
        ...(addressesByKey.get(key) ?? []),
        { element, point, street, houseNumber: number },
      ]);
    }
  }
  for (const entries of addressesByKey.values())
    for (const group of cluster(
      entries.sort((a, b) => byElementId(a.element, b.element)),
      ({ point }) => [point],
      100,
    )) {
      const [first] = group;
      places.push({
        id: `osm:address:${elementId(first.element)}:${first.houseNumber.replace(/\s/g, '')}`,
        name: `${first.street} ${first.houseNumber}`,
        kind: 'address',
        source: 'osm',
        precision: 'address',
        address: { street: first.street, houseNumber: first.houseNumber },
        sourceIds: [...new Set(group.map(({ element }) => elementId(element)))],
        geometry: { type: 'Point', coordinates: first.point },
      });
    }

  const streetNames = new Set([...waysByName.keys()].map(normalize));
  // Named sites: equal names close together are one site mapped several times
  // (a school as node and building, a river as twenty segments).
  const poisByName = new Map<
    string,
    Array<
      { element: OsmElement; point: Position; name: string } & NonNullable<
        ReturnType<typeof classifyPoi>
      >
    >
  >();
  for (const element of snapshot.pois) {
    const point = pointOf(element);
    const classified = element.tags && classifyPoi(element.tags);
    let name = element.tags?.name?.replace(/\s+/g, ' ').trim();
    // `Karlsruhe-Durlach` is how papers write the Stadtteil (96 titles), so a station
    // with that name would claim every one of them. Papers say `Bahnhof Durlach`.
    const stationDistrict = /^Karlsruhe[- ](.+)$/.exec(name ?? '')?.[1];
    if (
      classified?.kind === 'transit' &&
      stationDistrict &&
      districtNames.has(normalize(stationDistrict))
    )
      name = `Bahnhof ${stationDistrict}`;
    // A tram stop or square named like its street would only make the street ambiguous;
    // a directional name (`Südlich der Stuttgarter Straße`) would swallow the street.
    if (
      !name ||
      !point ||
      !classified ||
      name.length < 4 ||
      districtNames.has(normalize(name)) ||
      NOT_A_SITE.test(name) ||
      DEPARTMENT_OR_WORD.test(name) ||
      streetNames.has(normalize(name)) ||
      /^(?:Südlich|Nördlich|Östlich|Westlich|Zwischen)\b/.test(name)
    )
      continue;
    const key = normalize(name);
    poisByName.set(key, [...(poisByName.get(key) ?? []), { element, point, name, ...classified }]);
  }
  for (const entries of poisByName.values()) {
    const large = entries.every(({ precision }) => precision === 'representative');
    const groups = cluster(
      entries.sort((a, b) => byElementId(a.element, b.element)),
      ({ point }) => [point],
      large ? 3000 : 400,
    );
    if (groups.length >= GENERIC_CLUSTER_COUNT) continue;
    for (const group of groups) {
      const best = [...group].sort(
        (a, b) => a.rank - b.rank || byElementId(a.element, b.element),
      )[0];
      const aliases = findAliases(best.name);
      places.push({
        id: `osm:poi:${elementId(best.element)}`,
        name: best.name,
        ...(aliases.length ? { aliases } : {}),
        kind: best.kind,
        source: 'osm',
        precision: best.precision,
        sourceIds: group.map(({ element }) => elementId(element)).sort(),
        geometry: { type: 'Point', coordinates: best.point },
      });
    }
  }

  return {
    version: LOCATION_GAZETTEER_VERSION,
    sources: {
      osm: {
        url: OVERPASS_URL,
        license: 'ODbL 1.0 (https://opendatacommons.org/licenses/odbl/1-0/)',
        attribution: '© OpenStreetMap contributors',
        note: `Retrieved ${snapshot.retrievedOn}; OSM base ${[...new Set(Object.values(snapshot.osmBase))].sort().join(', ')}. Points are addresses or named-site reference points, not affected footprints.`,
        sha256: createHash('sha256')
          .update(
            canonicalStringify({
              streets: snapshot.streets,
              addresses: snapshot.addresses,
              pois: snapshot.pois,
            }),
          )
          .digest('hex'),
      },
    },
    places: places.sort((a, b) => a.id.localeCompare(b.id, 'en')),
  };
}
