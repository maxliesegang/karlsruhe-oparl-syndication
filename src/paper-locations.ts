import { createHash } from 'node:crypto';
import { canonicalStringify } from './docs-files.js';
import { isSubstantiveDocumentName, listDistricts } from './karlsruhe-districts.js';
import { maskTemplateBoilerplate } from './services/paper-document-template.js';
import { isMeetingRecordAttachment } from './services/paper-summary-source.js';
import { isMotionPaper } from './paper-submitters.js';
import { Paper, OParlFile } from './types/index.js';
import {
  createLocationCandidateExtractor,
  LocationCandidate,
  normalizeLocationName,
} from './paper-location-candidates.js';
import { LocationGazetteer } from './location-gazetteer.js';

export const LOCATION_EXTRACTION_VERSION = 7;
export const LOCATION_QUOTE_PREFIX = 150;
export interface LocationAttachment {
  file: OParlFile;
  text: string;
  current: boolean;
}
export interface LocationEvidence extends LocationCandidate {
  /** Match spelling after PDF dehyphenation; text/start/end retain the raw original. */
  matchedName: string;
  /**
   * Where the name was found. The paper's own document (`motion`, `substantive`)
   * carries most affected places; an annex counts (`supporting`) only when the own
   * document points into it, and is otherwise `background`: kept for audit, never
   * sent to the model. Measured on the 2026 review sample: annexes held 85% of the
   * candidates that were only context or wrong, and their affected places sat in
   * annexes the own document refers to (a site list, the contract partner's address).
   */
  source: 'title' | 'motion' | 'substantive' | 'target-list' | 'supporting' | 'background';
  fileId?: string;
  fileName?: string;
  sourceHash: string;
  quote: string;
  relevance: 'primary' | 'mentioned' | 'excluded';
  reason: string;
}
export interface ExtractedPaperLocation {
  key: string;
  name: string;
  kind: LocationCandidate['kind'];
  relevance: 'primary' | 'mentioned' | 'excluded';
  scope: LocationCandidate['scope'];
  resolution: LocationCandidate['resolution'];
  placeIds: string[];
  evidence: LocationEvidence[];
  evidenceCount: number;
  /** Every source the place was found in, not only those of the kept `evidence`. */
  sources: LocationEvidence['source'][];
}
export interface PaperLocationExtraction {
  sourceHash: string;
  titleCandidates: LocationCandidate[];
  locations: ExtractedPaperLocation[];
  selectedFiles: Array<{ id: string; kind: string; sourceHash: string }>;
  skippedFiles: Array<{ id: string; reason: string }>;
}

/** Masks keep every offset relative to the exact original attachment text. */
export function maskLocationBoilerplate(text: string): string {
  return maskTemplateBoilerplate(text)
    .split('\n')
    .map((line) =>
      /^\s*(?:Dienststelle:|Verantwortlich:|Vorlage Nr\.:|Gedruckt auf|Telefon|Telefax|E-Mail|Kontakt:|Ansprechpartner|www\.|https?:\/\/|--\s*\d+\s+of)/i.test(
        line,
      )
        ? ' '.repeat(line.length)
        : line,
    )
    .join('\n');
}

/** Remove PDF mid-word hyphenation, retaining a map back to exact original offsets. */
function prepareSourceText(text: string) {
  const segments: Array<{ start: number; end: number; originalStart: number }> = [];
  const chunks: string[] = [];
  let cursor = 0;
  let length = 0;
  for (const match of text.matchAll(/(?<=\p{L})-\r?\n[ \t]*(?=\p{Ll})/gu)) {
    const chunk = text.slice(cursor, match.index);
    segments.push({ start: length, end: length + chunk.length, originalStart: cursor });
    chunks.push(chunk);
    length += chunk.length;
    cursor = match.index + match[0].length;
  }
  const tail = text.slice(cursor);
  segments.push({ start: length, end: length + tail.length, originalStart: cursor });
  chunks.push(tail);
  return {
    text: chunks.join(''),
    offset(position: number, end = false) {
      const segment =
        segments.find(
          (segment) =>
            position >= segment.start && (end ? position <= segment.end : position < segment.end),
        ) ?? segments.at(-1)!;
      return segment.originalStart + position - segment.start;
    },
  };
}

/** The motion itself (`Antrag CDU_2`, `Anfrage Grötzingen`), not the reply or an annex. */
const MOTION_FILE_NAME =
  /^(?:Antrag|Anfrage|Änderungsantrag|Ergänzungsantrag|Änderungs-\/Ergänzungsantrag)\b(?!.*(?:Stellungnahme|Anlage))/i;

/** An annex by its label; anything else without a recognised own-document label is unknown. */
const ANNEX_FILE_NAME = /^(?:Anlage|Synopse|Lageplan|Planzeichnung|Präsentation)(?:\b|_)/i;

/**
 * The own document points into its annexes for content: `in der Anlage 1 genannten
 * Belegungsvereinbarung`, `(Anlage 1)`, `Übersicht der Standorte (Anlage 3)`, `siehe
 * Anlage`. Not the closing attachment list (`Anlagen Anlage 1: Lageplan`), which every
 * Vorlage has, nor `PV-Anlage`.
 */
const ANNEX_REFERENCE =
  /(?:in|aus|auf)\s+(?:der\s+|den\s+)?Anlage\w*\s*\d*\w?\s+(?:genannt|aufgeführt|dargestellt|aufgelistet)|\((?:\s*siehe)?\s*Anlagen?\s*\d*\w?(?:\s*(?:und|,|bis|-)\s*\d+\w?)*\s*\)|siehe\s+Anlage|Liste\s+von\s+\d+\s+Spielplätzen/iu;

const LOCAL_NAMES = new Set([
  'karlsruhe',
  'wettersbach',
  ...listDistricts().map((name) => name.toLocaleLowerCase('de')),
]);
// Inflections are listed, not wildcarded: `Begrün*` matched every Antrag's `Begründung`
// heading, `Einricht*` the noun `Einrichtungen` (facilities), `Öffn*` `Öffnungszeiten`
// and `Schließ*` `schließlich`. A Sanierungsgebiet is a designation, not works at a site.
const ACTION =
  /(?<!\p{L})(?:Umbau|Vollausbau|Neubau|Sanier(?!ungs(?:gebiet|beirat|satzung|träger))\p{L}*|Erweiterung\p{L}*|erweitern|erweitert|Aufstock\p{L}*|Rückbau|Abbau|Abbruch|Verkauf|Erwerb|Erricht\p{L}*|Schließung(?:en)?|schließen|Aufheb\p{L}*|Baumpflanz\p{L}*|Bepflanz\p{L}*|Begrün(?!d)\p{L}*|Umgestalt\p{L}*|Kanalauswechsl\p{L}*|Einrichtung|einrichten|Öffnung|öffnen|Eröffn\p{L}*|Ausbau|Brandschutz\p{L}*|Bauvorhaben)(?!\p{L})/iu;

export function classifyLocationEvidence(
  candidate: LocationCandidate,
  text: string,
  source: LocationEvidence['source'],
  title: string,
): Pick<LocationEvidence, 'relevance' | 'reason'> {
  const before = text.slice(Math.max(0, candidate.start - 180), candidate.start);
  const after = text.slice(candidate.end, candidate.end + 130);
  const postal = /\b\d{5}\s+([\p{Lu}][\p{L}-]+)/u.exec(after);
  if (source !== 'title' && /^[ \t]+\d+[,.]\d/.test(after))
    return {
      relevance: 'mentioned',
      reason:
        'Numeric table value follows the name; not evidence of an addressed site or local action.',
    };
  if (postal && !LOCAL_NAMES.has(postal[1].toLocaleLowerCase('de')))
    return {
      relevance: 'excluded',
      reason: `Address context is outside Karlsruhe (${postal[1]}).`,
    };
  if (
    candidate.kind === 'transit' &&
    /Polizeirevier\p{L}*\s*$|Polizeiinspektion\s*$/iu.test(before)
  )
    return {
      relevance: 'excluded',
      reason: 'Station-like name qualifies an institution, not a transport site.',
    };
  if (
    /(?:Umbesetzung|Besetzung|Bestellung|Zusammensetzung|Berufung|Wahl).*(?:Mitglieder|Gremium|Ausschuss|Sanierungsbeirat|Aufsichtsrat)/iu.test(
      title,
    )
  )
    return {
      relevance: 'mentioned',
      reason: 'Personnel/committee appointment paper, not evidence of a local physical effect.',
    };
  if (
    /(?:Rathaus am Marktplatz|Bürgersaal|Sitzungssaal)/i.test(before + candidate.text + after) &&
    /(?:Tagesordnung|Sitzung|Bürgersaal|Sitzungssaal)/i.test(before)
  )
    return { relevance: 'excluded', reason: 'Meeting venue, not a subject location.' };
  if (
    /(?:Außenstelle|Aussenstelle).*Standort/i.test(title) &&
    normalizeLocationName(title.slice(0, title.search(/Standort/i))).includes(
      normalizeLocationName(candidate.text),
    )
  )
    return {
      relevance: 'mentioned',
      reason: 'Institutional affiliation precedes the affected branch site.',
    };
  if (source === 'title')
    return {
      relevance: 'primary',
      reason: 'Explicit location in the paper title; relevance remains provisional.',
    };
  if (
    /zum Beispiel|beispielsweise|im Vergleich|vergleichbar|etwa in|zum Vergleich/i.test(
      before.slice(-100),
    )
  )
    return { relevance: 'mentioned', reason: 'Comparative/example context.' };
  if (source === 'target-list')
    return {
      relevance: 'primary',
      reason: 'Named in an action-specific site list referenced by the substantive paper.',
    };
  if (source === 'supporting' || source === 'background')
    return {
      relevance: 'mentioned',
      reason: 'Supporting material without a proven affected-site role.',
    };
  if (
    /seit\s+(?:19|20)\d{2}|unverändert|damals|historisch/iu.test(
      before.slice(-100) + after.slice(0, 100),
    )
  )
    return {
      relevance: 'mentioned',
      reason: 'Historical/existing-state context, not evidence of the proposed local action.',
    };
  // A faction's own motion text is about the places it names; its `Begründung`
  // describes the site. The administration's reply is judged by the rule below.
  if (source === 'motion')
    return {
      relevance: 'primary',
      reason: "Named in the motion's own text; requires review.",
    };
  const sentenceBefore = before
    .slice(-140)
    .split(/[.!?;]\s+/)
    .at(-1)!;
  const sentenceAfter = after.slice(0, 90).split(/[.!?;]\s+/)[0];
  if (ACTION.test(sentenceBefore + candidate.text + sentenceAfter))
    return {
      relevance: 'primary',
      reason: 'Local-action context in a substantive original; requires review.',
    };
  return {
    relevance: 'mentioned',
    reason: 'Place mention without sufficient evidence of a local effect.',
  };
}

/**
 * Candidates the model may judge: a resolved catalogue identity, not excluded, and
 * found somewhere other than an annex the own document never points into.
 */
export function isJudgeableLocation(location: ExtractedPaperLocation): boolean {
  return (
    location.relevance !== 'excluded' &&
    location.sources.some((source) => source !== 'background') &&
    location.placeIds.length > 0 &&
    !['ambiguous', 'unresolved'].includes(location.resolution)
  );
}

export function createPaperLocationExtractor(gazetteer: LocationGazetteer) {
  const extract = createLocationCandidateExtractor(gazetteer);
  return (
    paper: Pick<Paper, 'name' | 'id' | 'paperType'>,
    attachments: LocationAttachment[],
  ): PaperLocationExtraction => {
    const title = paper.name ?? '';
    const isMotion = isMotionPaper(paper.paperType ?? '');
    const skippedFiles: PaperLocationExtraction['skippedFiles'] = [];
    const eligible = attachments
      .filter(({ file, current, text }) => {
        const reason = isMeetingRecordAttachment(file.name)
          ? 'meeting-record'
          : !current
            ? 'stale-or-missing-text'
            : !text.trim()
              ? 'empty-text'
              : undefined;
        if (reason) skippedFiles.push({ id: file.id, reason });
        return !reason;
      })
      .sort((a, b) => a.file.id.localeCompare(b.file.id, 'en'));
    // The paper's own document. Without a recognisable label (39% of papers with
    // text: `Offenlage_MRZ`, a bare file number), every file not labelled as an
    // annex stands in for it, so such papers are not reduced to their title.
    const isOwn = (file: OParlFile) =>
      MOTION_FILE_NAME.test(file.name ?? '') || isSubstantiveDocumentName(file.name ?? '');
    const hasOwn = eligible.some(({ file }) => isOwn(file));
    const own = eligible.filter(({ file }) =>
      hasOwn ? isOwn(file) : !ANNEX_FILE_NAME.test(file.name ?? ''),
    );
    const ownIds = new Set(own.map(({ file }) => file.id));
    const referencesAnnex = own.some(({ text }) =>
      ANNEX_REFERENCE.test(maskLocationBoilerplate(text)),
    );
    const sources = [
      {
        source: 'title' as LocationEvidence['source'],
        text: title,
        original: title,
        file: undefined as OParlFile | undefined,
      },
      ...eligible.map(({ file, text }) => ({
        source: (isMotion && MOTION_FILE_NAME.test(file.name ?? '')
          ? 'motion'
          : ownIds.has(file.id)
            ? 'substantive'
            : !referencesAnnex
              ? 'background'
              : /Rückbau|Schließung/i.test(title) &&
                  /Übersicht|Liste|Standorte/i.test(file.name ?? '') &&
                  !/Präsentation|Aktuelle/i.test(file.name ?? '')
                ? 'target-list'
                : 'supporting') as LocationEvidence['source'],
        text: maskLocationBoilerplate(text),
        original: text,
        file,
      })),
    ];
    const evidence: LocationEvidence[] = [];
    const selectedFiles: PaperLocationExtraction['selectedFiles'] = [];
    let titleCandidates: LocationCandidate[] = [];
    for (const source of sources) {
      const sourceHash = createHash('sha256').update(source.original).digest('hex');
      if (source.file) selectedFiles.push({ id: source.file.id, kind: source.source, sourceHash });
      const prepared = prepareSourceText(source.text);
      const candidates = extract(prepared.text);
      if (source.source === 'title') titleCandidates = candidates;
      for (const candidate of candidates) {
        if (
          candidate.scope === 'address' &&
          source.source === 'target-list' &&
          /\b(?:KSP|KGA|bei|Nähe|Durchgänge)\b/iu.test(
            prepared.text.slice(
              Math.max(0, candidate.start - 45),
              candidate.end + (candidate.address?.length ?? 0) + 45,
            ),
          )
        )
          candidate.issues.push(
            'Nearby-site locator: address identifies the vicinity, not a proven affected property.',
          );
        const start = prepared.offset(candidate.start);
        const end = prepared.offset(candidate.end, true);
        const quote = source.original.slice(
          Math.max(0, start - LOCATION_QUOTE_PREFIX),
          Math.min(source.original.length, end + 180),
        );
        evidence.push({
          ...candidate,
          // A name hyphenated before a capital (`Nebenius-\nRealschule`) keeps its hyphen.
          matchedName: candidate.text
            .replace(/([-–])[ \t]*\r?\n[ \t]*/g, '$1')
            .replace(/\s+/g, ' '),
          text: source.original.slice(start, end),
          start,
          end,
          source: source.source,
          ...(source.file ? { fileId: source.file.id, fileName: source.file.name } : {}),
          sourceHash,
          quote,
          ...classifyLocationEvidence(candidate, prepared.text, source.source, title),
        });
      }
    }
    const grouped = new Map<string, LocationEvidence[]>();
    for (const item of evidence) {
      const key = `${item.scope}|${item.placeIds.length ? item.placeIds.join('|') : normalizeLocationName(item.matchedName)}|${['address', 'address-set'].includes(item.resolution) ? '' : (item.address ?? '').replace(/\s/g, '')}`;
      grouped.set(key, [...(grouped.get(key) ?? []), item]);
    }
    const rank = { primary: 0, mentioned: 1, excluded: 2 };
    const locations = [...grouped]
      .map(([key, items]) => {
        items.sort(
          (a, b) =>
            rank[a.relevance] - rank[b.relevance] ||
            (a.source === 'title' ? 0 : 1) - (b.source === 'title' ? 0 : 1),
        );
        const best = items[0];
        return {
          key,
          name: best.matchedName + (best.address ? ` ${best.address}` : ''),
          kind: best.kind,
          relevance: best.relevance,
          scope: best.scope,
          resolution: best.resolution,
          placeIds: best.placeIds,
          evidence: items.slice(0, 3),
          evidenceCount: items.length,
          sources: [...new Set(items.map(({ source }) => source))],
        };
      })
      .sort((a, b) => rank[a.relevance] - rank[b.relevance] || a.key.localeCompare(b.key, 'en'));
    return {
      sourceHash: createHash('sha256')
        .update(
          canonicalStringify({
            version: LOCATION_EXTRACTION_VERSION,
            title,
            selectedFiles,
            skippedFiles,
          }),
        )
        .digest('hex'),
      titleCandidates,
      locations,
      selectedFiles,
      skippedFiles,
    };
  };
}
