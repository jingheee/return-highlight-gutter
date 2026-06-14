/**
 * Pure helper used by the decoration manager and exposed for unit
 * tests. Returns the list of line ranges that would be turned into
 * decoration options. The actual `vscode.Range` construction happens
 * inside the manager; here we just propagate the data.
 */
export interface LineRangeInput {
  readonly line: number
  readonly startColumn: number
  readonly endColumn: number
}

export function toLineRangeOptions(ranges: readonly LineRangeInput[]): readonly { line: number }[] {
  return ranges.map((range) => ({ line: range.line }))
}
