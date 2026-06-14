# Return Highlight Gutter

AST-powered VS Code gutter icons for **Python**, **Go**, and **Java** `return` statements. Every syntactic `return_statement` is highlighted with a bundled theme-aware SVG icon in the editor gutter.

## Features

- Desktop VS Code extension only
- Parses Python, Go, and Java in-process with Tree-sitter Wasm
- Adds a visible gutter icon beside every syntactic `return_statement`
- Bundled SVG icons for light, dark, and high-contrast themes
- Debounced refresh on document open, change, save, active-editor switch, and visible-editor changes
- Max-file-size guard with silent no-op beyond the threshold
- China-friendly registry defaults with local override support

## Supported languages

| Language | Tree-sitter grammar | Activation event |
| --- | --- | --- |
| Python | `tree-sitter-python@0.25.0` | `onLanguage:python` |
| Go | `tree-sitter-go@0.25.0` | `onLanguage:go` |
| Java | `tree-sitter-java@0.23.5` | `onLanguage:java` |

The extension reads the `return_statement` AST node in each grammar; no language-server or semantic analysis is involved.

## Commands

| Command | Title | Description |
| --- | --- | --- |
| `return-highlight-gutter.refresh` | Refresh Return Highlight Gutter | Re-parses the active editor and re-applies gutter decorations. |

## Development

### Repository mirror defaults

- Bun/npm registry: `https://registry.npmmirror.com` (set in `bunfig.toml` and `.npmrc`)
- Optional Go helper:
  - `GOPROXY=https://goproxy.cn,direct`
  - `GOSUMDB=sum.golang.google.cn`
- Optional Python helper:
  - `PIP_INDEX_URL=https://mirrors.tuna.tsinghua.edu.cn/pypi/web/simple`

### Override precedence

1. Environment variables (e.g. `NPM_CONFIG_REGISTRY`, `BUN_CONFIG_REGISTRY`)
2. User-local tool config (`~/.npmrc`, `~/.bunfig.toml`, …)
3. Repository defaults in `.npmrc` and `bunfig.toml`

### Toolchain

| Tool | Pinned version |
| --- | --- |
| TypeScript | `6.0.3` |
| esbuild | `0.28.0` |
| web-tree-sitter | `0.26.9` |
| `@vscode/vsce` | `3.9.2` |
| `@vscode/test-electron` | `3.0.0` |
| `@vscode/test-cli` | `0.0.12` |
| `@types/vscode` | `1.120.0` |
| Biome | `2.4.16` |

### Commands

```bash
# install (uses the repo's mirror defaults)
rtk bun install

# build parsers + extension bundle
rtk bun run build

# unit tests (bun test runner)
rtk bun run test:unit

# integration tests (xvfb-run + @vscode/test-cli)
rtk bun run test:integration

# lint + typecheck
rtk bunx @biomejs/biome check .
rtk bunx tsc --noEmit -p tsconfig.json
rtk bunx tsc --noEmit -p tsconfig.integration.json

# package the VSIX
rtk bun run package
```

If `rtk` is unavailable, plain `bun` and `bunx` work as drop-in replacements.

## Architecture

- `src/parsers/parserLoader.ts` – lifecycle manager for `web-tree-sitter`; loads Python/Go/Java parsers once and caches instances.
- `src/analyzers/returnExtractor.ts` – walks the AST and emits a sorted, deduplicated list of line ranges where `return_statement` occurs.
- `src/decorations/decorationManager.ts` – owns a `TextEditorDecorationType` per theme kind, applies decorations, swaps the type on theme change, and disposes everything cleanly.
- `src/icons/iconResolver.ts` – maps `vscode.ColorThemeKind` to a theme variant; pure mapping lives in `themeVariants.ts` so unit tests can exercise it without the `vscode` module.
- `src/runtime/refreshPipeline.ts` – debounced event pipeline, max-size guard, stale-work cancellation, and a test-only `getActiveLineNumbersForDocument` API.
- `src/extension.ts` – activation, disposables, command registration, output channel.
- `assets/parsers/*.wasm` – vendored Tree-sitter runtime + language parsers.
- `assets/icons/*.svg` – bundled theme-aware gutter icons.

## Scope

- Supported languages: **Python, Go, Java** (syntactic `return_statement` only).
- Not included: web extension support, language-server integration, semantic analysis, hover/CodeLens/inline previews, side-bar UI, marketplace publishing automation.

## Troubleshooting

- **Tests fail in headless Linux with "Missing X server"**: the integration tests require a display. Use `xvfb-run -a bunx vscode-test` (or run the equivalent npm script `bun run test:integration` which already wraps it).
- **Parser fails to initialise**: ensure `assets/parsers/tree-sitter.wasm` and the language-specific Wasm files are present. Run `bun run build:parsers` to regenerate them from `node_modules`.
- **Bundling fails with `import.meta.url` errors**: `web-tree-sitter` is marked as an external in `scripts/build-extension.mjs` so its ESM `import.meta.url` is preserved at runtime.
