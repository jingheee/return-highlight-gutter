/**
 * Languages supported by the return-highlight-gutter extension.
 * Mapped to their tree-sitter node type for `return` statements.
 */
export const SUPPORTED_LANGUAGES = ["python", "go", "java"] as const
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number]

/**
 * The tree-sitter AST node name used for `return` statements in every
 * supported grammar (Python, Go, Java). Centralised so a future grammar
 * mismatch fails loudly here.
 */
export const RETURN_STATEMENT_NODE_TYPE = "return_statement"

/**
 * 0-based line range returned by the AST extractor and consumed by
 * the decoration manager.
 */
export interface LineRange {
  readonly line: number
  readonly startColumn: number
  readonly endColumn: number
}

/**
 * Map of language id to the parser Wasm file name (relative to
 * `assets/parsers/`). Kept in sync with `scripts/build-parsers.mjs`.
 */
export const LANGUAGE_WASM_FILES: Readonly<Record<SupportedLanguage, string>> = {
  python: "tree-sitter-python.wasm",
  go: "tree-sitter-go.wasm",
  java: "tree-sitter-java.wasm",
}

/**
 * Map of language id to the VS Code document selector prefix.
 */
export const LANGUAGE_SELECTORS: Readonly<Record<SupportedLanguage, string>> = {
  python: "python",
  go: "go",
  java: "java",
}

/**
 * Maximum file size (in bytes) that the extension will parse. Larger
 * files are silently skipped to keep typing latency low.
 */
export const MAX_PARSE_BYTES = 256 * 1024

/**
 * Debounce window (milliseconds) applied to text-change refreshes.
 */
export const REFRESH_DEBOUNCE_MS = 150

/**
 * Gutter icon file names per theme kind. `light`, `dark`, and
 * `highContrast` come from `vscode.ColorThemeKind`.
 */
export const GUTTER_ICON_FILES = {
  light: "return-light.svg",
  dark: "return-dark.svg",
  highContrast: "return-high-contrast.svg",
} as const

export type GutterIconVariant = keyof typeof GUTTER_ICON_FILES
