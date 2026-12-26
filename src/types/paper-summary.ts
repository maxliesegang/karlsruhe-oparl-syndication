/** What a summarizer returns; the published record is `PaperSummary` in paper-summary-contract.ts. */
export interface GeneratedPaperSummary {
  summary: string;
  keyPoints: string[];
  /**
   * The verbatim passage the model quoted for each key point, index-aligned with
   * `keyPoints`; `''` where it gave none. Absent when it gave none at all. Only
   * input to the source lookup — never published as is.
   */
  keyPointQuotes?: string[];
  /**
   * The model that actually answered, when it is not the summarizer's primary
   * one. `PaperSummarizer.model` is a static field, so a summarizer that can
   * fall back to a second model reports the real one here rather than mutating
   * itself — papers are summarized concurrently through one instance.
   */
  provider?: string;
  model?: string;
}
