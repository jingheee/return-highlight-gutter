import { Language, type Language as LanguageType, Parser } from "web-tree-sitter"

import { ParserError } from "../shared/errors"
import type { FsReader } from "../shared/fsReader"
import { LANGUAGE_WASM_FILES, SUPPORTED_LANGUAGES, type SupportedLanguage } from "../shared/types"

const TREE_SITTER_WASM_FILE = "tree-sitter.wasm"
const PARSERS_DIR = "assets/parsers"

interface ParserLoaderOptions {
  /**
   * Filesystem path to the extension root. Used to resolve the
   * bundled parser wasm files. We accept a plain string (no `vscode`
   * dependency) so unit tests can run without the extension host.
   */
  readonly extensionRootPath: string
  readonly fsReader: FsReader
  /**
   * Override hook for unit tests; if omitted, the real
   * `web-tree-sitter` Parser class is used.
   */
  readonly parserFactory?: typeof Parser
  /**
   * Override hook for the runtime wasm locate callback. Defaults to
   * resolving `fileName` under `<extensionRootPath>/assets/parsers/`.
   */
  readonly locateFile?: (fileName: string) => string
}

interface CacheEntry {
  readonly parser: Parser
  readonly language: LanguageType
}

/**
 * Lazily initialises `web-tree-sitter`, loads the requested language
 * grammar once, and caches parser instances.
 */
export function createParserLoader(options: ParserLoaderOptions): ParserLoader {
  return new ParserLoaderImpl(options)
}

export interface ParserLoader {
  init(): Promise<void>
  getParser(languageId: SupportedLanguage): Promise<Parser>
  dispose(): void
  isInitialised(): boolean
}

class ParserLoaderImpl implements ParserLoader {
  private readonly extensionRootPath: string
  private readonly fsReader: FsReader
  private readonly parserFactory: typeof Parser
  private readonly locateFileImpl: (fileName: string) => string
  private initialised = false
  private readonly cache: Map<SupportedLanguage, CacheEntry> = new Map()

  public constructor(options: ParserLoaderOptions) {
    this.extensionRootPath = options.extensionRootPath
    this.fsReader = options.fsReader
    this.parserFactory = options.parserFactory ?? Parser
    this.locateFileImpl =
      options.locateFile ?? ((fileName: string) => this.runtimeWasmPath(fileName))
  }

  public isInitialised(): boolean {
    return this.initialised
  }

  public async init(): Promise<void> {
    if (this.initialised) {
      return
    }
    try {
      await this.parserFactory.init({
        locateFile: (fileName: string) => this.locateFileImpl(fileName),
      })
      this.initialised = true
    } catch (cause) {
      throw new ParserError("wasm-load", "Failed to initialise web-tree-sitter runtime", cause)
    }
  }

  public async getParser(languageId: SupportedLanguage): Promise<Parser> {
    if (!SUPPORTED_LANGUAGES.includes(languageId)) {
      throw new ParserError("unsupported", `Unsupported language: ${languageId}`)
    }
    if (!this.initialised) {
      await this.init()
    }
    const cached = this.cache.get(languageId)
    if (cached) {
      return cached.parser
    }
    const language = await this.loadLanguage(languageId)
    const parser = new this.parserFactory()
    parser.setLanguage(language)
    this.cache.set(languageId, { parser, language })
    return parser
  }

  public dispose(): void {
    for (const entry of this.cache.values()) {
      try {
        entry.parser.delete()
      } catch {
        // Best-effort: tree-sitter parsers ignore repeated delete calls.
      }
    }
    this.cache.clear()
    this.initialised = false
  }

  private runtimeWasmPath(fileName: string): string {
    // The emscripten runtime asks for `web-tree-sitter.wasm`; we
    // rename it to `tree-sitter.wasm` when bundling. Translate the
    // request back to our shipped filename.
    const shippedName = fileName === "web-tree-sitter.wasm" ? TREE_SITTER_WASM_FILE : fileName
    return joinPath(this.extensionRootPath, PARSERS_DIR, shippedName)
  }

  private async loadLanguage(languageId: SupportedLanguage): Promise<LanguageType> {
    const wasmFile = LANGUAGE_WASM_FILES[languageId]
    const filePath = joinPath(this.extensionRootPath, PARSERS_DIR, wasmFile)
    try {
      const bytes = await this.fsReader.readFile(filePath)
      return await Language.load(bytes)
    } catch (cause) {
      throw new ParserError(
        "language-load",
        `Failed to load ${languageId} parser (${wasmFile})`,
        cause,
      )
    }
  }
}

function joinPath(...segments: readonly string[]): string {
  const parts: string[] = []
  for (const segment of segments) {
    if (!segment) {
      continue
    }
    if (parts.length === 0) {
      parts.push(segment)
    } else {
      const trimmed = segment.replace(/^[/\\]+|[/\\]+$/g, "")
      if (trimmed) {
        parts.push(trimmed)
      }
    }
  }
  return parts.join("/")
}

export const TREE_SITTER_RUNTIME_WASM = TREE_SITTER_WASM_FILE
