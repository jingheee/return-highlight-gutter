import { describe, expect, test } from "bun:test"

import {
  COLOR_THEME_KIND,
  ICON_FILE_BY_VARIANT,
  iconVariantForKind,
} from "../../src/icons/themeVariants"
import { GUTTER_ICON_FILES } from "../../src/shared/types"

describe("icon variant mapping (themeVariants)", () => {
  test("iconVariantForKind maps every ColorThemeKind value", () => {
    expect(iconVariantForKind(COLOR_THEME_KIND.Light)).toBe("light")
    expect(iconVariantForKind(COLOR_THEME_KIND.Dark)).toBe("dark")
    expect(iconVariantForKind(COLOR_THEME_KIND.HighContrast)).toBe("highContrast")
    expect(iconVariantForKind(COLOR_THEME_KIND.HighContrastLight)).toBe("highContrast")
  })

  test("ICON_FILE_BY_VARIANT is consistent with GUTTER_ICON_FILES", () => {
    expect(ICON_FILE_BY_VARIANT.light).toBe(GUTTER_ICON_FILES.light)
    expect(ICON_FILE_BY_VARIANT.dark).toBe(GUTTER_ICON_FILES.dark)
    expect(ICON_FILE_BY_VARIANT.highContrast).toBe(GUTTER_ICON_FILES.highContrast)
  })

  test("icon file names are all SVGs", () => {
    expect(ICON_FILE_BY_VARIANT.light).toMatch(/\.svg$/)
    expect(ICON_FILE_BY_VARIANT.dark).toMatch(/\.svg$/)
    expect(ICON_FILE_BY_VARIANT.highContrast).toMatch(/\.svg$/)
  })
})
