import { afterEach, beforeAll, describe, expect, test } from "bun:test"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { Parser } from "web-tree-sitter"

import { createParserLoader, TREE_SITTER_RUNTIME_WASM } from "../../src/parsers/parserLoader"
import { isParserError } from "../../src/shared/errors"
import type { FsReader } from "../../src/shared/fsReader"
import type { SupportedLanguage } from "../../src/shared/types"

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..")
const PARSERS_DIR = path.join(REPO_ROOT, "assets", "parsers")

beforeAll(async () => {
  await Parser.init({
    locateFile: (fileName: string) =>
      path.join(PARSERS_DIR, fileName === "web-tree-sitter.wasm" ? "tree-sitter.wasm" : fileName),
  })
})

const supportedLanguages: readonly SupportedLanguage[] = ["python", "go", "java"]

const trackers: Array<{ dispose: () => void }> = []

afterEach(() => {
  while (trackers.length > 0) {
    const t = trackers.pop()
    t?.dispose()
  }
})

describe("parser loader", () => {
  test("TREE_SITTER_RUNTIME_WASM points at the runtime wasm filename", () => {
    expect(TREE_SITTER_RUNTIME_WASM).toBe("tree-sitter.wasm")
  })

  test("loads and caches parsers for every supported language", async () => {
    const loader = createParserLoader({
      extensionRootPath: REPO_ROOT,
      fsReader: makeNodeFsReader(),
    })
    trackers.push(loader)
    await loader.init()
    const firstCalls = new Map<SupportedLanguage, Parser>()
    for (const lang of supportedLanguages) {
      const parser = await loader.getParser(lang)
      firstCalls.set(lang, parser)
    }
    for (const lang of supportedLanguages) {
      const second = await loader.getParser(lang)
      const first = firstCalls.get(lang)
      expect(first).toBeDefined()
      if (first) {
        expect(second).toBe(first)
      }
    }
  })

  test("rejects unsupported language with ParserError(unsupported)", async () => {
    const loader = createParserLoader({
      extensionRootPath: REPO_ROOT,
      fsReader: makeNodeFsReader(),
    })
    trackers.push(loader)
    await loader.init()
    try {
      await loader.getParser("rust" as unknown as SupportedLanguage)
      throw new Error("expected ParserError")
    } catch (error) {
      expect(isParserError(error)).toBe(true)
      if (isParserError(error)) {
        expect(error.code).toBe("unsupported")
      }
    }
  })

  test("throws ParserError(language-load) when the wasm file is missing", async () => {
    const fsReader = makeMissingFsReader()
    const loader = createParserLoader({
      extensionRootPath: REPO_ROOT,
      fsReader,
      locateFile: (fileName: string) => path.join(PARSERS_DIR, fileName),
    })
    trackers.push(loader)
    await loader.init()
    try {
      await loader.getParser("python")
      throw new Error("expected ParserError")
    } catch (error) {
      expect(isParserError(error)).toBe(true)
      if (isParserError(error)) {
        expect(error.code).toBe("language-load")
      }
    }
  })

  test("dispose clears the cache and resets initialisation", async () => {
    const loader = createParserLoader({
      extensionRootPath: REPO_ROOT,
      fsReader: makeNodeFsReader(),
    })
    await loader.init()
    await loader.getParser("python")
    expect(loader.isInitialised()).toBe(true)
    loader.dispose()
    expect(loader.isInitialised()).toBe(false)
  })
})

function makeNodeFsReader(): FsReader {
  return {
    async readFile(filePath: string): Promise<Uint8Array> {
      const buf = await readFile(filePath)
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)
    },
  }
}

function makeMissingFsReader(): FsReader {
  return {
    async readFile(_path: string): Promise<Uint8Array> {
      throw new Error("ENOENT: file not present")
    },
  }
}
