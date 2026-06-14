import {
  type Disposable,
  type LogOutputChannel,
  type TextDocument,
  type TextDocumentChangeEvent,
  type TextEditor,
  window,
  workspace,
} from "vscode"

import type { ReturnExtractor } from "../analyzers/returnExtractor"
import type { DecorationManager } from "../decorations/decorationManager"
import { isParserError } from "../shared/errors"
import {
  LANGUAGE_SELECTORS,
  MAX_PARSE_BYTES,
  REFRESH_DEBOUNCE_MS,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from "../shared/types"

export interface RefreshPipeline {
  start(): void
  refreshNow(document?: TextDocument): Promise<void>
  stop(): void
  /**
   * For tests: synchronously get the most recent ranges applied to a document.
   */
  getActiveLineNumbersForDocument(uri: string): readonly number[]
  dispose(): void
}

export interface RefreshPipelineOptions {
  readonly extractor: ReturnExtractor
  readonly decorationManager: DecorationManager
  readonly outputChannel?: LogOutputChannel
  readonly debug?: boolean
}

export function createRefreshPipeline(options: RefreshPipelineOptions): RefreshPipeline {
  return new RefreshPipelineImpl(options)
}

class RefreshPipelineImpl implements RefreshPipeline, Disposable {
  private readonly extractor: ReturnExtractor
  private readonly decorationManager: DecorationManager
  private readonly outputChannel: LogOutputChannel | undefined
  private readonly debug: boolean

  private readonly documentRanges: Map<string, readonly number[]> = new Map()
  private readonly disposables: Disposable[] = []
  private debounceTimer: ReturnType<typeof setTimeout> | undefined
  private pendingDocument: TextDocument | undefined
  private sequenceCounter = 0

  public constructor(options: RefreshPipelineOptions) {
    this.extractor = options.extractor
    this.decorationManager = options.decorationManager
    this.outputChannel = options.outputChannel
    this.debug = options.debug ?? false
  }

  public start(): void {
    this.disposables.push(
      window.onDidChangeActiveTextEditor((editor) => {
        if (editor) {
          this.scheduleRefresh(editor.document, 0)
        } else {
          this.applyEmptyActive()
        }
      }),
      window.onDidChangeVisibleTextEditors((editors) => {
        for (const editor of editors) {
          this.scheduleRefresh(editor.document, 0)
        }
      }),
      workspace.onDidOpenTextDocument((document) => {
        this.scheduleRefresh(document, 0)
      }),
      workspace.onDidChangeTextDocument((event: TextDocumentChangeEvent) => {
        this.scheduleRefresh(event.document, REFRESH_DEBOUNCE_MS)
      }),
      workspace.onDidSaveTextDocument((document) => {
        this.scheduleRefresh(document, 0)
      }),
      window.onDidChangeActiveColorTheme(() => {
        this.decorationManager.onDidChangeTheme()
        for (const editor of window.visibleTextEditors) {
          this.scheduleRefresh(editor.document, 0)
        }
      }),
    )
  }

  public async refreshNow(document?: TextDocument): Promise<void> {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer)
      this.debounceTimer = undefined
    }
    if (document) {
      await this.processDocument(document)
      return
    }
    const editor = window.activeTextEditor
    if (editor) {
      await this.processDocument(editor.document)
    }
  }

  public stop(): void {
    this.dispose()
  }

  public dispose(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer)
      this.debounceTimer = undefined
    }
    for (const disposable of this.disposables) {
      disposable.dispose()
    }
    this.disposables.length = 0
    this.documentRanges.clear()
  }

  public getActiveLineNumbersForDocument(uri: string): readonly number[] {
    return this.documentRanges.get(uri) ?? []
  }

  private applyEmptyActive(): void {
    const editor = window.activeTextEditor
    if (editor) {
      this.decorationManager.clearDecorations(editor)
    }
  }

  private scheduleRefresh(document: TextDocument, delayMs: number): void {
    this.pendingDocument = document
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer)
    }
    if (delayMs <= 0) {
      void this.processDocument(document)
      return
    }
    this.debounceTimer = setTimeout(() => {
      const target = this.pendingDocument
      this.debounceTimer = undefined
      this.pendingDocument = undefined
      if (target) {
        void this.processDocument(target)
      }
    }, delayMs)
  }

  private async processDocument(document: TextDocument): Promise<void> {
    const sequence = ++this.sequenceCounter
    const languageId = document.languageId as SupportedLanguage | string
    const editor = this.findEditorForDocument(document)
    this.debugLog(
      `processDocument: uri=${document.uri.toString()} lang=${languageId} bytes=${document.getText().length} editor=${Boolean(editor)}`,
    )
    if (!SUPPORTED_LANGUAGES.includes(languageId as SupportedLanguage)) {
      if (editor) {
        this.decorationManager.clearDecorations(editor)
      }
      this.documentRanges.set(document.uri.toString(), [])
      return
    }
    if (document.getText().length > MAX_PARSE_BYTES) {
      this.debugLog(
        `skip ${document.uri.toString()}: ${document.getText().length} bytes > ${MAX_PARSE_BYTES}`,
      )
      if (editor) {
        this.decorationManager.clearDecorations(editor)
      }
      this.documentRanges.set(document.uri.toString(), [])
      return
    }
    try {
      const ranges = await this.extractor.extract(
        document.getText(),
        languageId as SupportedLanguage,
      )
      this.debugLog(
        `extracted ${ranges.length} ranges for ${document.uri.toString()}: ${JSON.stringify(ranges.map((r) => r.line))}`,
      )
      if (sequence !== this.sequenceCounter) {
        return
      }
      if (editor) {
        this.decorationManager.applyDecorations(editor, ranges)
      }
      this.documentRanges.set(
        document.uri.toString(),
        ranges.map((r) => r.line),
      )
    } catch (error) {
      if (sequence !== this.sequenceCounter) {
        return
      }
      const message = isParserError(error) ? `${error.code}: ${error.message}` : String(error)
      this.debugLog(`parse failed for ${document.uri.toString()}: ${message}`)
      this.outputChannel?.error(`[return-highlight-gutter] parse failed: ${message}`)
      if (editor) {
        this.decorationManager.clearDecorations(editor)
      }
      this.documentRanges.set(document.uri.toString(), [])
    }
  }

  private findEditorForDocument(document: TextDocument): TextEditor | undefined {
    return window.visibleTextEditors.find(
      (e) => e.document.uri.toString() === document.uri.toString(),
    )
  }

  private debugLog(message: string): void {
    if (!this.debug) {
      return
    }
    this.outputChannel?.info(`[return-highlight-gutter] ${message}`)
  }
}

export const SUPPORTED_LANGUAGE_SELECTORS = SUPPORTED_LANGUAGES.map((lang) => ({
  language: LANGUAGE_SELECTORS[lang],
}))
