import { describe, expect, test } from "bun:test"

import {
  MAX_PARSE_BYTES,
  REFRESH_DEBOUNCE_MS,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from "../../src/shared/types"

describe("refresh pipeline constants", () => {
  test("MAX_PARSE_BYTES is 256 KiB", () => {
    expect(MAX_PARSE_BYTES).toBe(256 * 1024)
  })

  test("REFRESH_DEBOUNCE_MS is a small positive value", () => {
    expect(REFRESH_DEBOUNCE_MS).toBeGreaterThan(0)
    expect(REFRESH_DEBOUNCE_MS).toBeLessThanOrEqual(1000)
  })

  test("supported languages list contains python, go, java", () => {
    const list: readonly SupportedLanguage[] = [...SUPPORTED_LANGUAGES]
    expect(list).toContain("python")
    expect(list).toContain("go")
    expect(list).toContain("java")
  })
})
