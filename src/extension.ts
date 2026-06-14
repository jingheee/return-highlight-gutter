import { commands, type ExtensionContext, type LogOutputChannel, window, workspace } from "vscode"

import { createReturnExtractor } from "./analyzers/returnExtractor"
import { createDecorationManager } from "./decorations/decorationManager"
import { createParserLoader, type ParserLoader } from "./parsers/parserLoader"
import { createRefreshPipeline, type RefreshPipeline } from "./runtime/refreshPipeline"
import { createNodeFsReader } from "./shared/fsReader"
import type { ExtensionExports } from "./testsupport/extensionApi"

const COMMAND_REFRESH = "return-highlight-gutter.refresh"
const DEBUG_OUTPUT_CHANNEL_NAME = "Return Highlight Gutter"

export async function activate(context: ExtensionContext): Promise<ExtensionExports> {
  const debug = process.env["RETURN_HIGHLIGHT_GUTTER_DEBUG"] === "1"
  const outputChannel: LogOutputChannel | undefined = debug
    ? window.createOutputChannel(DEBUG_OUTPUT_CHANNEL_NAME, { log: true })
    : undefined

  const fsReader = createNodeFsReader()
  const parserLoader: ParserLoader = createParserLoader({
    extensionRootPath: context.extensionUri.fsPath,
    fsReader,
  })

  await safeInit(parserLoader, outputChannel)
  const extractor = createReturnExtractor(parserLoader)
  const decorationManager = createDecorationManager(context.extensionUri)
  const refreshPipeline: RefreshPipeline = createRefreshPipeline({
    extractor,
    decorationManager,
    ...(outputChannel ? { outputChannel } : {}),
    debug,
  })

  refreshPipeline.start()
  registerCommands(context, refreshPipeline)
  registerDisposables(context, parserLoader, decorationManager, refreshPipeline, outputChannel)

  for (const editor of window.visibleTextEditors) {
    await refreshPipeline.refreshNow(editor.document)
  }

  return {
    getActiveReturnLineNumbers(): readonly number[] {
      return decorationManager.getActiveLineNumbers()
    },
    async __test__getActiveReturnLineNumbersForDocument(
      uriString: string,
    ): Promise<readonly number[]> {
      return refreshPipeline.getActiveLineNumbersForDocument(uriString)
    },
  }
}

export function deactivate(): void {
  // disposables are handled by `context.subscriptions`
}

function registerCommands(context: ExtensionContext, refreshPipeline: RefreshPipeline): void {
  const refreshCommand = commands.registerCommand(COMMAND_REFRESH, async () => {
    const editor = window.activeTextEditor
    if (!editor) {
      return
    }
    await refreshPipeline.refreshNow(editor.document)
  })
  context.subscriptions.push(refreshCommand)
}

function registerDisposables(
  context: ExtensionContext,
  parserLoader: ParserLoader,
  decorationManager: ReturnType<typeof createDecorationManager>,
  refreshPipeline: RefreshPipeline,
  outputChannel: LogOutputChannel | undefined,
): void {
  context.subscriptions.push(
    parserLoader,
    decorationManager,
    refreshPipeline,
    workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration("workbench.colorTheme")) {
        // Pipeline reacts via onDidChangeActiveColorTheme; nothing else to do.
      }
    }),
  )
  if (outputChannel) {
    context.subscriptions.push(outputChannel)
  }
}

async function safeInit(
  parserLoader: ParserLoader,
  outputChannel: LogOutputChannel | undefined,
): Promise<void> {
  try {
    await parserLoader.init()
  } catch (error) {
    outputChannel?.error(
      `[return-highlight-gutter] parser init failed: ${(error as Error).message}`,
    )
  }
}
