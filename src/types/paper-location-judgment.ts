import type { SpatialUnit } from '../locations/spatial.js';
/**
 * What a named place is to the paper. `affected`: the proposal acts on it or it is
 * the site of the facility concerned. `context`: named to locate, compare or
 * enumerate. `none`: the match is not a place in this text at all.
 */
export type PlaceRole = 'affected' | 'context' | 'none';

/**
 * A model's reading of which candidate places a paper affects. Content-addressed
 * like `PaperSummary`: `sourceHash` covers exactly what the model saw, so a paper
 * whose candidates and quotes are unchanged is never sent again.
 */
export interface PaperLocationJudgment {
  id: string;
  sourceHash: string;
  promptVersion: string;
  provider: string;
  model: string;
  generatedAt: string;
  /** Keyed by the extraction's location key; candidates the model left out are absent. */
  places: Record<string, PlaceRole>;
  units?: SpatialUnit[];
}
