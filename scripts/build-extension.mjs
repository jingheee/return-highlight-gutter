import { build } from "esbuild"
import { fileURLToPath } from "node:url"
import path from "node:path"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

await build({
  bundle: true,
  entryPoints: ["src/extension.ts"],
  external: ["vscode"],
  format: "cjs",
  outfile: "dist/extension.cjs",
  platform: "node",
  sourcemap: true,
  target: "node20",
  define: {
    "import.meta.url": JSON.stringify(`file://${__filename}`),
    "import.meta.dirname": JSON.stringify(__dirname),
  },
})
