import { cp, mkdir, stat } from "node:fs/promises"
import { createRequire } from "node:module"
import path from "node:path"

const require = createRequire(import.meta.url)
const outputDirectoryPath = path.resolve("assets/parsers")

const parserAssets = [
  {
    sourcePackagePath: "web-tree-sitter/web-tree-sitter.wasm",
    targetFileName: "tree-sitter.wasm",
  },
  {
    sourcePackagePath: "tree-sitter-python/tree-sitter-python.wasm",
    targetFileName: "tree-sitter-python.wasm",
  },
  {
    sourcePackagePath: "tree-sitter-go/tree-sitter-go.wasm",
    targetFileName: "tree-sitter-go.wasm",
  },
  {
    sourcePackagePath: "tree-sitter-java/tree-sitter-java.wasm",
    targetFileName: "tree-sitter-java.wasm",
  },
]

await mkdir(outputDirectoryPath, { recursive: true })

for (const parserAsset of parserAssets) {
  const sourceFilePath = require.resolve(parserAsset.sourcePackagePath)
  const targetFilePath = path.join(outputDirectoryPath, parserAsset.targetFileName)
  const sourceFileStats = await stat(sourceFilePath)

  if (sourceFileStats.size === 0) {
    throw new Error(`Parser asset is empty: ${sourceFilePath}`)
  }

  await cp(sourceFilePath, targetFilePath)
  console.log(`Copied ${parserAsset.targetFileName} (${sourceFileStats.size} bytes)`)
}
