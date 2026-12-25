import type { SpatialUnit } from '../../locations/spatial.js';
import { PlaceRole } from '../../types/index.js';

export interface PaperLocationCandidateInput {
  /** Short id the model must answer with (`O1`, `O2`, …); never a free-text name. */
  id: string;
  name: string;
  kind: string;
  quotes: string[];
}

export interface PaperLocationJudgmentRequest {
  /** Provider conversation id; OpenCode Go rejects a request without one. */
  sessionId: string;
  heading: string;
  contextText: string;
  candidates: PaperLocationCandidateInput[];
}

export interface GeneratedPaperLocationJudgment {
  /** Keyed by candidate id. Ids the request did not contain are dropped. */
  places: Record<string, PlaceRole>;
  units?: SpatialUnit[];
  /** The model that answered, when it is not the judge's primary one. */
  model?: string;
}

export interface PaperLocationJudge {
  readonly providerName: string;
  readonly model: string;
  judge(request: PaperLocationJudgmentRequest): Promise<GeneratedPaperLocationJudgment>;
}
