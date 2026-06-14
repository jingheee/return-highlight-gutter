import { GUTTER_ICON_FILES, type GutterIconVariant } from "../shared/types"

/**
 * Map VS Code `ColorThemeKind` numeric values to our theme variant
 * without depending on the `vscode` module at runtime. The numeric
 * values are stable and are exposed via `COLOR_THEME_KIND` for tests
 * that want to drive the function deterministically.
 */
export const COLOR_THEME_KIND = {
  Light: 1,
  Dark: 2,
  HighContrast: 3,
  HighContrastLight: 4,
} as const

export type ColorThemeKindValue = (typeof COLOR_THEME_KIND)[keyof typeof COLOR_THEME_KIND]

export function iconVariantForKind(kind: ColorThemeKindValue): GutterIconVariant {
  switch (kind) {
    case COLOR_THEME_KIND.Light:
      return "light"
    case COLOR_THEME_KIND.Dark:
      return "dark"
    case COLOR_THEME_KIND.HighContrast:
    case COLOR_THEME_KIND.HighContrastLight:
      return "highContrast"
    default:
      return "dark"
  }
}

export const ICON_FILE_BY_VARIANT: Readonly<Record<GutterIconVariant, string>> = {
  light: GUTTER_ICON_FILES.light,
  dark: GUTTER_ICON_FILES.dark,
  highContrast: GUTTER_ICON_FILES.highContrast,
}
