import { build } from "esbuild"

await build({
  bundle: false,
  entryPoints: ["test/integration/extension.test.ts"],
  format: "cjs",
  outdir: ".build/integration",
  outExtension: { ".js": ".cjs" },
  platform: "node",
  sourcemap: true,
  target: "node20",
})
