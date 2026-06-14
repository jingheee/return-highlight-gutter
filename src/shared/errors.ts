/**
 * Typed errors surfaced by the parser loader. `code` is machine
 * readable; `message` is shown in the output channel / logs.
 */
export type ParserErrorCode = "wasm-load" | "language-load" | "unsupported"

export class ParserError extends Error {
  public readonly code: ParserErrorCode
  public readonly cause: unknown

  public constructor(code: ParserErrorCode, message: string, cause?: unknown) {
    super(message)
    this.name = "ParserError"
    this.code = code
    this.cause = cause
  }
}

export function isParserError(value: unknown): value is ParserError {
  return value instanceof ParserError
}
