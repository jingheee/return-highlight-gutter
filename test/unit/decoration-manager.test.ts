import { describe, expect, test } from "bun:test"

import { toLineRangeOptions } from "./decoration-manager-helper"

interface FakeDecoration {
  line: number
}

describe("decoration manager (line range helper)", () => {
  test("toLineRangeOptions produces one option per input range", () => {
    const options = toLineRangeOptions([
      { line: 1, startColumn: 0, endColumn: 0 },
      { line: 5, startColumn: 0, endColumn: 0 },
    ])
    expect(options).toHaveLength(2)
  })

  test("toLineRangeOptions returns empty array for empty input", () => {
    const options = toLineRangeOptions([])
    expect(options).toEqual([])
  })

  test("helper output shape preserves line numbers", () => {
    const options = toLineRangeOptions([
      { line: 7, startColumn: 0, endColumn: 0 },
    ]) as FakeDecoration[]
    expect(options[0]?.line).toBe(7)
  })
})
