import {
  type ColorThemeKind,
  type DecorationOptions,
  DecorationRangeBehavior,
  Range,
  type TextEditor,
  type TextEditorDecorationType,
  type Uri,
  window,
} from "vscode"
import { disposeDecorationType, iconUriForTheme } from "../icons/iconResolver"
import type { LineRange } from "../shared/types"

export interface DecorationManager {
  applyDecorations(editor: TextEditor, ranges: readonly LineRange[]): void
  clearDecorations(editor: TextEditor): void
  onDidChangeTheme(): void
  getActiveLineNumbers(): readonly number[]
  dispose(): void
}

export function createDecorationManager(extensionUri: Uri): DecorationManager {
  return new DecorationManagerImpl(extensionUri)
}

class DecorationManagerImpl implements DecorationManager {
  private readonly extensionUri: Uri
  private currentType: TextEditorDecorationType | undefined
  private readonly decorationsByEditor: Map<string, readonly LineRange[]> = new Map()
  private currentThemeKind: ColorThemeKind

  public constructor(extensionUri: Uri) {
    this.extensionUri = extensionUri
    this.currentThemeKind = window.activeColorTheme.kind
    this.currentType = this.createTypeForTheme(this.currentThemeKind)
  }

  public applyDecorations(editor: TextEditor, ranges: readonly LineRange[]): void {
    this.ensureFreshType()
    const key = editorKey(editor)
    this.decorationsByEditor.set(key, ranges)
    const options = toDecorationOptions(ranges)
    editor.setDecorations(
      this.currentType ?? this.createTypeForTheme(this.currentThemeKind),
      options,
    )
  }

  public clearDecorations(editor: TextEditor): void {
    const key = editorKey(editor)
    this.decorationsByEditor.delete(key)
    editor.setDecorations(this.currentType ?? this.createTypeForTheme(this.currentThemeKind), [])
  }

  public onDidChangeTheme(): void {
    this.currentThemeKind = window.activeColorTheme.kind
    const newType = this.createTypeForTheme(this.currentThemeKind)
    disposeDecorationType(this.currentType)
    this.currentType = newType
    // Reapply previously stored decorations so the new theme's icon takes effect.
    for (const editor of window.visibleTextEditors) {
      const key = editorKey(editor)
      const ranges = this.decorationsByEditor.get(key)
      if (ranges && ranges.length > 0) {
        editor.setDecorations(newType, toDecorationOptions(ranges))
      } else {
        editor.setDecorations(newType, [])
      }
    }
  }

  public getActiveLineNumbers(): readonly number[] {
    const editor = window.activeTextEditor
    if (!editor) {
      return []
    }
    const ranges = this.decorationsByEditor.get(editorKey(editor))
    if (!ranges) {
      return []
    }
    return ranges.map((r) => r.line)
  }

  public dispose(): void {
    disposeDecorationType(this.currentType)
    this.currentType = undefined
    this.decorationsByEditor.clear()
  }

  private ensureFreshType(): void {
    if (!this.currentType) {
      this.currentType = this.createTypeForTheme(this.currentThemeKind)
    }
  }

  private createTypeForTheme(kind: ColorThemeKind): TextEditorDecorationType {
    const iconPath = iconUriForTheme(this.extensionUri, kind)
    return window.createTextEditorDecorationType({
      gutterIconPath: iconPath,
      gutterIconSize: "16px",
      rangeBehavior: DecorationRangeBehavior.OpenOpen,
    })
  }
}

function toDecorationOptions(ranges: readonly LineRange[]): DecorationOptions[] {
  return ranges.map((r) => ({
    range: new Range(r.line, 0, r.line, 0),
  }))
}

function editorKey(editor: TextEditor): string {
  const doc = editor.document
  return `${doc.uri.toString()}|${doc.version}`
}
