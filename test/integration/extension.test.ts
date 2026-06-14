import { strict as assert } from "node:assert"
import { promises as fs } from "node:fs"
import path from "node:path"

import * as vscode from "vscode"

import type { ExtensionExports } from "../../src/testsupport/extensionApi"

const REPO_ROOT = path.resolve(__dirname, "..", "..")

interface ExpectedFixture {
  readonly languageId: string
  readonly file: string
  readonly expectedLines: readonly number[]
}

async function loadFixture(
  expectedRelPath: string,
): Promise<{ source: string; expected: ExpectedFixture }> {
  const expectedPath = path.join(REPO_ROOT, "test", "fixtures", expectedRelPath)
  const raw = await fs.readFile(expectedPath, "utf8")
  const expected = JSON.parse(raw) as ExpectedFixture
  const sourcePath = path.join(REPO_ROOT, "test", "fixtures", expected.file)
  const source = await fs.readFile(sourcePath, "utf8")
  return { source, expected }
}

async function openAndWait(
  _languageId: string,
  fileName: string,
  content: string,
): Promise<vscode.TextDocument> {
  const filePath = path.join(REPO_ROOT, "test", "fixtures", fileName)
  await fs.writeFile(filePath, content, "utf8")
  const uri = vscode.Uri.file(filePath)
  const doc = await vscode.workspace.openTextDocument(uri)
  await vscode.window.showTextDocument(doc)
  // Give the refresh pipeline a moment to process (debounced up to 150ms).
  await new Promise((resolve) => setTimeout(resolve, 400))
  return doc
}

suite("Return Highlight Gutter", () => {
  test("activates and exposes test API", async () => {
    const extension = vscode.extensions.getExtension<ExtensionExports>(
      "omni.return-highlight-gutter",
    )
    assert.ok(extension, "extension must be present in the test host")
    const activatedExtension = await extension.activate()
    const lines = activatedExtension.getActiveReturnLineNumbers()
    assert.ok(Array.isArray(lines))
  })

  test("extracts python return lines for the python fixture", async () => {
    const extension = vscode.extensions.getExtension<ExtensionExports>(
      "omni.return-highlight-gutter",
    )
    assert.ok(extension)
    const activated = await extension.activate()
    const { expected, source } = await loadFixture("python/expected.json")
    const fileName = `python/${expected.file.split("/").pop()}`
    const doc = await openAndWait(expected.languageId, fileName, source)
    const lines = await activated.__test__getActiveReturnLineNumbersForDocument(doc.uri.toString())
    assert.deepEqual(
      [...lines].sort((a, b) => a - b),
      [...expected.expectedLines].sort((a, b) => a - b),
    )
  })

  test("extracts go return lines for the go fixture", async () => {
    const extension = vscode.extensions.getExtension<ExtensionExports>(
      "omni.return-highlight-gutter",
    )
    assert.ok(extension)
    const activated = await extension.activate()
    const { expected, source } = await loadFixture("go/expected.json")
    const fileName = `go/${expected.file.split("/").pop()}`
    const doc = await openAndWait(expected.languageId, fileName, source)
    const lines = await activated.__test__getActiveReturnLineNumbersForDocument(doc.uri.toString())
    assert.deepEqual(
      [...lines].sort((a, b) => a - b),
      [...expected.expectedLines].sort((a, b) => a - b),
    )
  })

  test("extracts java return lines for the java fixture", async () => {
    const extension = vscode.extensions.getExtension<ExtensionExports>(
      "omni.return-highlight-gutter",
    )
    assert.ok(extension)
    const activated = await extension.activate()
    const { expected, source } = await loadFixture("java/expected.json")
    const fileName = `java/${expected.file.split("/").pop()}`
    const doc = await openAndWait(expected.languageId, fileName, source)
    const lines = await activated.__test__getActiveReturnLineNumbersForDocument(doc.uri.toString())
    assert.deepEqual(
      [...lines].sort((a, b) => a - b),
      [...expected.expectedLines].sort((a, b) => a - b),
    )
  })

  test("empty python fixture yields no return lines", async () => {
    const extension = vscode.extensions.getExtension<ExtensionExports>(
      "omni.return-highlight-gutter",
    )
    assert.ok(extension)
    const activated = await extension.activate()
    const { expected, source } = await loadFixture("python/empty.expected.json")
    const fileName = `python/${expected.file.split("/").pop()}`
    const doc = await openAndWait(expected.languageId, fileName, source)
    const lines = await activated.__test__getActiveReturnLineNumbersForDocument(doc.uri.toString())
    assert.deepEqual([...lines], [])
  })

  test("refresh command is contributed and palette-invokable", async () => {
    const commands = await vscode.commands.getCommands(true)
    assert.ok(commands.includes("return-highlight-gutter.refresh"))
  })
})
