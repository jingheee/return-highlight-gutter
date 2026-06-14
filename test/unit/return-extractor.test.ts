import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { Parser } from "web-tree-sitter"

import { collectReturnRanges, createReturnExtractor } from "../../src/analyzers/returnExtractor"
import { createParserLoader, type ParserLoader } from "../../src/parsers/parserLoader"
import {
  LANGUAGE_WASM_FILES,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from "../../src/shared/types"

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..")
const PARSERS_DIR = path.join(REPO_ROOT, "assets", "parsers")

const FIXTURES: ReadonlyArray<{
  languageId: SupportedLanguage
  sourceFile: string
  expectedFile: string
}> = [
  {
    languageId: "python",
    sourceFile: "test/fixtures/python/returns.py",
    expectedFile: "test/fixtures/python/expected.json",
  },
  {
    languageId: "go",
    sourceFile: "test/fixtures/go/returns.go",
    expectedFile: "test/fixtures/go/expected.json",
  },
  {
    languageId: "java",
    sourceFile: "test/fixtures/java/Returns.java",
    expectedFile: "test/fixtures/java/expected.json",
  },
]

const EMPTY_FIXTURES: ReadonlyArray<{
  languageId: SupportedLanguage
  sourceFile: string
  expectedFile: string
}> = [
  {
    languageId: "python",
    sourceFile: "test/fixtures/python/empty.py",
    expectedFile: "test/fixtures/python/empty.expected.json",
  },
  {
    languageId: "go",
    sourceFile: "test/fixtures/go/empty.go",
    expectedFile: "test/fixtures/go/empty.expected.json",
  },
  {
    languageId: "java",
    sourceFile: "test/fixtures/java/empty.java",
    expectedFile: "test/fixtures/java/empty.expected.json",
  },
]

let loader: ParserLoader | undefined

beforeAll(async () => {
  await Parser.init({
    locateFile: (fileName: string) =>
      path.join(PARSERS_DIR, fileName === "web-tree-sitter.wasm" ? "tree-sitter.wasm" : fileName),
  })
  const createdLoader = createParserLoader({
    extensionRootPath: REPO_ROOT,
    fsReader: makeNodeFsReader(),
  })
  await createdLoader.init()
  loader = createdLoader
})

afterAll(() => {
  loader?.dispose()
  loader = undefined
})

describe("return extractor", () => {
  for (const fixture of FIXTURES) {
    test(`extracts ${fixture.languageId} return lines from ${fixture.sourceFile}`, async () => {
      const source = await readFile(path.join(REPO_ROOT, fixture.sourceFile), "utf8")
      const expected = JSON.parse(
        await readFile(path.join(REPO_ROOT, fixture.expectedFile), "utf8"),
      ) as { expectedLines: readonly number[] }
      const extractor = loader ? createReturnExtractor(loader) : null
      if (!extractor) {
        throw new Error("loader not initialised")
      }
      const ranges = await extractor.extract(source, fixture.languageId)
      const lines = ranges.map((r) => r.line)
      expect(lines).toEqual([...expected.expectedLines])
    })
  }

  for (const fixture of EMPTY_FIXTURES) {
    test(`empty ${fixture.languageId} fixture yields no lines`, async () => {
      const source = await readFile(path.join(REPO_ROOT, fixture.sourceFile), "utf8")
      const extractor = loader ? createReturnExtractor(loader) : null
      if (!extractor) {
        throw new Error("loader not initialised")
      }
      const ranges = await extractor.extract(source, fixture.languageId)
      expect(ranges).toHaveLength(0)
    })
  }

  test("collectReturnRanges skips non-return_statement nodes", () => {
    const fakeRoot = makeFakeNode("module", 0, 0, [
      makeFakeNode("return_statement", 5, 1),
      makeFakeNode("expression_statement", 10, 1),
      makeFakeNode("return_statement", 7, 1),
    ])
    const ranges = collectReturnRanges(
      fakeRoot as unknown as Parameters<typeof collectReturnRanges>[0],
    )
    expect(ranges.map((r) => r.line)).toEqual([5, 7])
  })

  test("deduplicates repeated return_statement on the same line", () => {
    const fakeRoot = makeFakeNode("module", 0, 0, [
      makeFakeNode("return_statement", 3, 1),
      makeFakeNode("return_statement", 3, 1),
    ])
    const ranges = collectReturnRanges(
      fakeRoot as unknown as Parameters<typeof collectReturnRanges>[0],
    )
    expect(ranges).toHaveLength(1)
    expect(ranges[0]?.line).toBe(3)
  })

  test("supported language list is python | go | java", () => {
    expect([...SUPPORTED_LANGUAGES].sort()).toEqual(["go", "java", "python"])
    expect(LANGUAGE_WASM_FILES.python).toBe("tree-sitter-python.wasm")
    expect(LANGUAGE_WASM_FILES.go).toBe("tree-sitter-go.wasm")
    expect(LANGUAGE_WASM_FILES.java).toBe("tree-sitter-java.wasm")
  })
})

function makeFakeNode(
  type: string,
  row: number,
  _length: number,
  children: FakeNode[] = [],
): FakeNode {
  let first: FakeNode | null = null
  let prev: FakeNode | null = null
  for (const child of children) {
    if (!first) {
      first = child
    }
    if (prev) {
      prev.nextSibling = child
    }
    prev = child
  }
  return {
    type,
    startPosition: { row, column: 0 },
    endPosition: { row, column: 1 },
    firstChild: first,
    nextSibling: null,
  }
}

interface FakeNode {
  type: string
  startPosition: { row: number; column: number }
  endPosition: { row: number; column: number }
  firstChild: FakeNode | null
  nextSibling: FakeNode | null
}

function makeNodeFsReader(): import("../../src/shared/fsReader").FsReader {
  return {
    async readFile(filePath: string): Promise<Uint8Array> {
      const buf = await readFile(filePath)
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)
    },
  }
}
