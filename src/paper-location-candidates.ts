import { GazetteerPlace, LocationGazetteer, LocationKind } from './location-gazetteer.js';

export interface LocationCandidate {
  /** Exact substring and offsets in the original title; never synthesized evidence. */
  text: string;
  start: number;
  end: number;
  kind: LocationKind;
  scope: 'place' | 'address' | 'junction';
  address?: string;
  /** Place ids are candidates, not confirmed effects or address coordinates. */
  placeIds: string[];
  resolution:
    | 'named-feature'
    | 'address'
    | 'address-set'
    | 'representative'
    | 'street-only'
    | 'ambiguous'
    | 'unresolved';
  issues: string[];
}

const GENERIC_NAMES = new Set([
  'straße',
  'strasse',
  'platz',
  'weg',
  'ring',
  'schule',
  'park',
  'allee',
  'radweg',
  'fahrradweg',
  'parkplatz',
  'grundschule',
  'gemeinschaftsschule',
  'gewerbeschule',
  // Forum Recht, school cafeterias and a building described as a pavilion all
  // resolved to unrelated, uniquely named POIs. Keep qualified names eligible.
  'forum',
  'mensa',
  'pavillon',
  // Types of institution, some mapped under the bare type, others reached through the
  // alias of a longer name (`Realschule Rüppurr`). `Grötzinger Wochenmarkt` landed in
  // the Südstadt and every `Grund- und Hauptschule` in Daxlanden.
  'hochschule',
  'musikschule',
  'realschule',
  'berufsfachschule',
  'sportschule',
  'volksschule',
  'grund- und hauptschule',
  'grund- und realschule',
  'gemeindehaus',
  'gemeindezentrum',
  'evangelisches gemeindezentrum',
  'ökumenisches gemeindezentrum',
  'friedhofskapelle',
  'kinderhaus',
  'waldkindergarten',
  'ev. kindergarten',
  'freier kindergarten',
  'sonderschulkindergarten',
  'städt. kindertagesstätte',
  'städtischer schülerhort',
  'rathaus',
  'wochenmarkt',
  'abendmarkt',
  'schulgarten',
  'kleingartengebiet',
  'großer spielplatz',
  'wasserspielplatz',
  'spiel- und sportanlage',
  'multisportfeld',
  'volleyballfeld',
  'planschbecken',
  'schwimmerbecken',
  'mehrzweckbecken',
  'warmwasserbecken',
  'großer saal',
  'kleiner saal',
  // A construction site mapped under its builder, who also buys land elsewhere.
  'peter gross bau',
]);
/** Numbered parts of some larger site: every cemetery has a `Feld 6`. */
const NUMBERED_PART = /^(?:Atelier|Becken|Feld|Halle|Mauer|Sporthalle) (?:\d+|[IVX]+|[A-Z])$/;

/** Names that cannot identify a site on their own. Qualified names stay eligible. */
function isGenericName(name: string): boolean {
  return GENERIC_NAMES.has(name.toLocaleLowerCase('de')) || NUMBERED_PART.test(name);
}

const WORD = '[\\p{L}\\p{N}]';

function escapePattern(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Limited spelling variants, never fuzzy matching. Offsets stay in the original. */
function namePattern(name: string): string {
  // `Alte Weingartener Straße` is written `Alten …` after a preposition, as is `Alter …`.
  const old = /^Alte[rs]? /.exec(name)?.[0];
  if (old) return `(?:Alte|Alter|Alten|Altem|Altes)\\s+${namePattern(name.slice(old.length))}`;
  return escapePattern(name.normalize('NFC'))
    .replace(/straße|strasse/gi, '(?:straße|strasse|str\\.)')
    .replace(/ß/g, '(?:ß|ss)')
    .replace(/-/g, '(?:[-–][ \\t]*\\r?\\n[ \\t]*|[-–\\s])')
    .replace(/ +/g, '\\s+');
}

function addressAfter(title: string, end: number): string | undefined {
  const tail = title.slice(end);
  const match =
    /^[ \t]*(\d{1,3}(?:[ \t]?[a-z](?!\.\p{L}))?(?:[ \t]*[-–+/][ \t]*\d{1,3}(?:[ \t]?[a-z](?!\.\p{L}))?)*)(?![\p{L}\d])/iu.exec(
      tail,
    );
  if (match && /^[,.]\d/.test(tail.slice(match[0].length))) return undefined;
  return match?.[1];
}

/** One word as every spelling `namePattern` accepts for it: `Kaiserstr.`, `Alten`, `ss`. */
function wordKey(word: string): string {
  return word
    .normalize('NFC')
    .toLocaleLowerCase('de')
    .replace(/ß/g, 'ss')
    .replace(/(?:strasse|str)$/, 'str')
    .replace(/^alt(?:e|er|en|em|es)$/, 'alter');
}

export function normalizeLocationName(text: string): string {
  return text
    .normalize('NFC')
    .toLocaleLowerCase('de')
    .replace(/str\./g, 'strasse')
    .replace(/ß/g, 'ss')
    .replace(/[-–\s]+/g, ' ')
    .replace(/^alt(?:e|er|en|em|es) /, 'alter ')
    .trim();
}

/** Build once for the corpus. The longest name starting at a word wins; aliases can collide. */
export function createLocationCandidateExtractor(gazetteer: LocationGazetteer) {
  const names = new Map<string, GazetteerPlace[]>();
  const namesByKey = new Map<string, GazetteerPlace[]>();
  const placesById = new Map(gazetteer.places.map((place) => [place.id, place]));
  const addresses = new Map<string, string[]>();
  for (const place of gazetteer.places) {
    if (place.kind === 'address' && place.address) {
      const key = `${normalizeLocationName(place.address.street)}|${place.address.houseNumber.replace(/\s/g, '').toLocaleLowerCase('de')}`;
      addresses.set(key, [...(addresses.get(key) ?? []), place.id]);
      continue;
    }
    for (const name of [place.name, ...(place.aliases ?? [])]) {
      if (name.length < 4 || isGenericName(name)) continue;
      const pattern = namePattern(name);
      const places = names.get(pattern) ?? [];
      if (!places.some(({ id }) => id === place.id)) places.push(place);
      names.set(pattern, places);
      const key = normalizeLocationName(name);
      const keyed = namesByKey.get(key) ?? [];
      if (!keyed.some(({ id }) => id === place.id)) keyed.push(place);
      namesByKey.set(key, keyed);
    }
  }
  // Indexed by first word instead of one combined alternation: V8 tries a ~5,000-way
  // alternation branch by branch at every position, which took minutes over the
  // archive's 290 MB. A word lookup tests only the few names that can start there.
  const patternsByFirstWord = new Map<string, Map<string, RegExp>>();
  for (const [pattern, places] of names)
    for (const place of places)
      for (const name of [place.name, ...(place.aliases ?? [])]) {
        if (namePattern(name) !== pattern) continue;
        const word = wordKey(/[\p{L}\p{N}]+/u.exec(name.normalize('NFC'))?.[0] ?? '');
        const patterns = patternsByFirstWord.get(word) ?? new Map<string, RegExp>();
        patterns.set(pattern, new RegExp(`(?:${pattern})(?!${WORD})`, 'iuy'));
        patternsByFirstWord.set(word, patterns);
      }
  function* findNames(text: string): Generator<{ 0: string; index: number }> {
    const words = /[\p{L}\p{N}]+/gu;
    let word: RegExpExecArray | null;
    while ((word = words.exec(text))) {
      let longest: string | undefined;
      for (const pattern of patternsByFirstWord.get(wordKey(word[0]))?.values() ?? []) {
        pattern.lastIndex = word.index;
        const match = pattern.exec(text);
        if (match && (!longest || match[0].length > longest.length)) longest = match[0];
      }
      if (!longest) continue;
      yield { 0: longest, index: word.index };
      words.lastIndex = word.index + longest.length;
    }
  }

  return (title: string): LocationCandidate[] => {
    const candidates: LocationCandidate[] = [];
    for (const match of findNames(title)) {
      const places = namesByKey.get(normalizeLocationName(match[0]))!;
      const unique = [...new Map(places.map((place) => [place.id, place])).values()];
      const end = match.index + match[0].length;
      const address = unique.some(({ kind }) => kind === 'street' || kind === 'square')
        ? addressAfter(title, end)
        : undefined;
      candidates.push({
        text: match[0],
        start: match.index,
        end,
        kind: unique[0].kind,
        scope: address ? 'address' : 'place',
        ...(address ? { address } : {}),
        placeIds: unique.map(({ id }) => id).sort(),
        resolution: unique.length > 1 ? 'ambiguous' : address ? 'street-only' : 'named-feature',
        issues: address
          ? ['House number is evidence only; no address coordinate is available.']
          : [],
      });
    }

    // Keep explicit but unknown names visible in the audit, without inventing coordinates.
    // This is candidate discovery, not NER or a claim that the place exists.
    const unknown =
      /(?<![\p{L}\p{N}])(?:[\p{Lu}][\p{L}\d]*(?:-[\p{L}\d]+)*-?(?:[Ss]traße|[Ss]trasse|[Ss]tr\.|[Pp]latz|[Aa]llee|[Ww]eg|[Gg]asse|-[Rr]ing|[Pp]romenade)|[\p{Lu}][\p{L}-]*(?:[Ss]chule|[Gg]ymnasium)|Platz der [\p{Lu}][\p{L}-]+)(?![\p{L}\p{N}])/gu;
    for (const match of title.matchAll(unknown)) {
      const start = match.index;
      const end = start + match[0].length;
      if (isGenericName(match[0])) continue;
      if (candidates.some((candidate) => start < candidate.end && end > candidate.start)) continue;
      const kind: LocationKind = /schule|gymnasium/i.test(match[0])
        ? 'school'
        : /platz$/i.test(match[0])
          ? 'square'
          : 'street';
      const address = kind === 'street' || kind === 'square' ? addressAfter(title, end) : undefined;
      candidates.push({
        text: match[0],
        start,
        end,
        kind,
        scope: address ? 'address' : 'place',
        ...(address ? { address } : {}),
        placeIds: [],
        resolution: 'unresolved',
        issues: ['Lexical candidate only; absent from the gazetteer and may be generic.'],
      });
    }
    candidates.sort((a, b) => a.start - b.start);
    for (let index = 1; index < candidates.length; index++) {
      const previous = candidates[index - 1];
      const current = candidates[index];
      if (
        previous.kind === 'street' &&
        current.kind === 'street' &&
        /^\s*\/\s*$/.test(title.slice(previous.end, current.start))
      ) {
        for (const candidate of [previous, current]) {
          candidate.scope = 'junction';
          candidate.resolution = candidate.resolution === 'ambiguous' ? 'ambiguous' : 'street-only';
          candidate.issues.push(
            'Junction named; the road geometry is not a resolved junction coordinate.',
          );
        }
      }
    }
    for (const candidate of candidates) {
      const context = title.slice(Math.max(0, candidate.start - 160), candidate.end + 160);
      if (/-\//.test(context) && candidate.kind === 'street') {
        candidate.scope = 'junction';
        candidate.resolution =
          candidate.resolution === 'ambiguous'
            ? 'ambiguous'
            : candidate.placeIds.length
              ? 'street-only'
              : 'unresolved';
        candidate.issues.push(
          'Abbreviated street list: omitted stems are not resolved by this prototype.',
        );
      }
      if (/Benennung|Namensgebung/i.test(context))
        candidate.issues.push('Naming proposal: the name may not exist yet.');
      if (
        /(?<!\p{L})(?:(?:nördlich|südlich|östlich|westlich)\p{L}*|zwischen|Abschnitt|Teilflächen|Geh- und Radweg)/iu.test(
          context,
        )
      ) {
        candidate.issues.push(
          'Partial extent: the full feature does not describe the affected area.',
        );
      }
      if (/(?:Bestellung|Besetzung|Zusammensetzung).*Mitglied|Sanierungsbeirat/i.test(context))
        candidate.issues.push(
          'Administrative title: a place name need not imply a physical local effect.',
        );
      if (candidate.resolution === 'ambiguous')
        candidate.issues.push('Multiple geographic candidates; no automatic selection.');
      if (candidate.scope === 'address' && candidate.address) {
        const streetNames = candidate.placeIds.map((id) => placesById.get(id)!.name);
        if (!streetNames.length) streetNames.push(candidate.text);
        const numbers = candidate.address
          .split('+')
          .map((part) => part.replace(/\s/g, '').toLocaleLowerCase('de'));
        const matches = numbers.map((number) => [
          ...new Set(
            streetNames.flatMap(
              (name) => addresses.get(`${normalizeLocationName(name)}|${number}`) ?? [],
            ),
          ),
        ]);
        if (matches.every((ids) => ids.length === 1)) {
          candidate.placeIds = matches.flat();
          candidate.resolution = matches.length === 1 ? 'address' : 'address-set';
          candidate.issues = candidate.issues.filter(
            (issue) =>
              !issue.startsWith('House number') && !issue.startsWith('Multiple geographic'),
          );
        } else if (matches.some((ids) => ids.length > 1)) {
          candidate.placeIds = [...new Set(matches.flat())];
          candidate.resolution = 'ambiguous';
          candidate.issues.push('Address key has multiple point records; no automatic selection.');
        }
      } else if (
        candidate.scope === 'place' &&
        candidate.placeIds.length === 1 &&
        placesById.get(candidate.placeIds[0])?.precision === 'representative'
      ) {
        candidate.resolution = 'representative';
        candidate.issues.push(
          'Catalogue point represents a street name; it is not the affected extent.',
        );
      }
    }
    return candidates;
  };
}
