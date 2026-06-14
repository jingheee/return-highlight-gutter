import { type ColorThemeKind, type TextEditorDecorationType, Uri, window } from "vscode"

import { GUTTER_ICON_FILES, type GutterIconVariant } from "../shared/types"
import { iconVariantForKind } from "./themeVariants"

const ICONS_DIR = "assets/icons"

export function iconVariantForTheme(kind: ColorThemeKind): GutterIconVariant {
  return iconVariantForKind(kind as unknown as Parameters<typeof iconVariantForKind>[0])
}

export function iconUriForTheme(extensionUri: Uri, kind: ColorThemeKind): Uri {
  const variant = iconVariantForTheme(kind)
  const fileName = GUTTER_ICON_FILES[variant]
  return Uri.joinPath(extensionUri, ICONS_DIR, fileName)
}

export interface IconResolver {
  resolveIconUri(): Uri
  resolveDecorationOptions(): { gutterIconPath: string; gutterIconSize: string }
}

export function createIconResolver(extensionUri: Uri): IconResolver {
  return {
    resolveIconUri(): Uri {
      return iconUriForTheme(extensionUri, window.activeColorTheme.kind)
    },
    resolveDecorationOptions(): { gutterIconPath: string; gutterIconSize: string } {
      return {
        gutterIconPath: this.resolveIconUri().toString(),
        gutterIconSize: "16px",
      }
    },
  }
}

export function disposeDecorationType(type: TextEditorDecorationType | undefined): void {
  if (!type) {
    return
  }
  try {
    type.dispose()
  } catch {
    // best-effort
  }
}
