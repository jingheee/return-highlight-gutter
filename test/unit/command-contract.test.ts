import { describe, expect, test } from "bun:test"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

interface PackageJson {
  readonly contributes?: {
    readonly commands?: readonly {
      readonly command: string
      readonly title: string
      readonly category?: string
    }[]
  }
}

describe("command contribution contract", () => {
  test("package.json contributes a refresh command with title and category", async () => {
    const packageJsonPath = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      "..",
      "..",
      "package.json",
    )
    const raw = await readFile(packageJsonPath, "utf8")
    const pkg = JSON.parse(raw) as PackageJson
    const commands = pkg.contributes?.commands ?? []
    const refresh = commands.find((c) => c.command === "return-highlight-gutter.refresh")
    expect(refresh).toBeDefined()
    expect(refresh?.title).toBeTruthy()
    expect(refresh?.category).toBeTruthy()
  })
})
