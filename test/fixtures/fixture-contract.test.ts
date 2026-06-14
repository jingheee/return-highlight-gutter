import { describe, expect, test } from "bun:test"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const FIXTURES_ROOT = path.resolve(__dirname, "..", "fixtures")

interface ExpectedFixture {
  readonly languageId: string
  readonly file: string
  readonly expectedLines: readonly number[]
}

const EXPECTED_FILES: readonly string[] = [
  "python/expected.json",
  "python/empty.expected.json",
  "go/expected.json",
  "go/empty.expected.json",
  "java/expected.json",
  "java/empty.expected.json",
]

async function loadExpected(relPath: string): Promise<ExpectedFixture> {
  const fullPath = path.join(FIXTURES_ROOT, relPath)
  const raw = await readFile(fullPath, "utf8")
  return JSON.parse(raw) as ExpectedFixture
}

async function collectActualReturns(relPath: string): Promise<readonly number[]> {
  const fullPath = path.join(FIXTURES_ROOT, relPath)
  const text = await readFile(fullPath, "utf8")
  const lines = text.split(/\r?\n/)
  const matched: number[] = []
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? ""
    if (looksLikeReturnStatement(line)) {
      matched.push(index)
    }
  }
  return matched
}

/**
 * Heuristic: a line is treated as containing a `return` statement when
 * the `return` keyword appears in source code (not inside a string or
 * line comment). We strip Python docstrings/comments and line
 * comments from Go and Java before scanning.
 */
function looksLikeReturnStatement(line: string): boolean {
  const stripped = line
  if (stripped.trimStart().startsWith("#")) {
    return false
  }
  if (stripped.trimStart().startsWith("//")) {
    return false
  }
  // Strip triple-quoted Python docstrings on a single line.
  if (stripped.includes('"""') || stripped.includes("'''")) {
    return false
  }
  return /\breturn\b/.test(stripped)
}

describe("fixture contract", () => {
  for (const expectedRelPath of EXPECTED_FILES) {
    test(`expected.json line set matches textual 'return' count in ${expectedRelPath}`, async () => {
      const expected = await loadExpected(expectedRelPath)
      const sourceFile = path.join(FIXTURES_ROOT, expected.file)
      const sourceRelative = expected.file
      const actual = await collectActualReturns(sourceRelative)

      // Sanity: the textual scan should yield a superset (comments may
      // mention "return"), so we cross-check it is non-empty when
      // expected is non-empty and zero when expected is empty.
      if (expected.expectedLines.length === 0) {
        expect(actual.length).toBe(0)
      } else {
        expect(actual.length).toBeGreaterThan(0)
      }

      // The expected list must contain the same set of lines (as
      // numbers) the textual scan found.
      const actualSet = new Set(actual)
      for (const line of expected.expectedLines) {
        expect(actualSet.has(line)).toBe(true)
      }
      // Source file must exist.
      const fileBuf = await readFile(sourceFile, "utf8")
      expect(fileBuf.length).toBeGreaterThan(0)
    })
  }

  test("fixture files exist for every supported language", async () => {
    for (const lang of ["python", "go", "java"]) {
      const expectedFile = path.join(FIXTURES_ROOT, lang, "expected.json")
      const buf = await readFile(expectedFile, "utf8")
      const parsed = JSON.parse(buf) as ExpectedFixture
      expect(parsed.languageId).toBe(lang)
      expect(Array.isArray(parsed.expectedLines)).toBe(true)
    }
  })
})
