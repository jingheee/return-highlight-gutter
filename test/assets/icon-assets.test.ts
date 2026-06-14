import { describe, expect, test } from "bun:test"
import { readdir, readFile, stat } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ICON_DIR = path.resolve(__dirname, "../../assets/icons")

const REQUIRED_ICONS = ["return-light.svg", "return-dark.svg", "return-high-contrast.svg"]

describe("gutter icon assets", () => {
  test("all required SVG icons are present and non-empty", async () => {
    const entries = await readdir(ICON_DIR)
    for (const name of REQUIRED_ICONS) {
      expect(entries).toContain(name)
      const fullPath = path.join(ICON_DIR, name)
      const stats = await stat(fullPath)
      expect(stats.size).toBeGreaterThan(0)
    }
  })

  test("every icon file starts with an <svg> root element", async () => {
    const entries = await readdir(ICON_DIR)
    for (const entry of entries) {
      if (!entry.endsWith(".svg")) continue
      const content = await readFile(path.join(ICON_DIR, entry), "utf8")
      expect(content).toMatch(/<svg[\s>]/i)
    }
  })
})
