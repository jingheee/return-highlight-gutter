import type { Node, Parser } from "web-tree-sitter"

import type { ParserLoader } from "../parsers/parserLoader"
import { type LineRange, RETURN_STATEMENT_NODE_TYPE, type SupportedLanguage } from "../shared/types"

export interface ReturnExtractor {
  extract(source: string, languageId: SupportedLanguage): Promise<readonly LineRange[]>
}

export function createReturnExtractor(loader: ParserLoader): ReturnExtractor {
  return {
    async extract(source: string, languageId: SupportedLanguage): Promise<readonly LineRange[]> {
      const parser = await loader.getParser(languageId)
      const tree = parser.parse(source)
      if (!tree) {
        return []
      }
      const collected: LineRange[] = []
      const seen = new Set<number>()
      walk(tree.rootNode, (node) => {
        if (node.type !== RETURN_STATEMENT_NODE_TYPE) {
          return
        }
        const line = node.startPosition.row
        if (seen.has(line)) {
          return
        }
        seen.add(line)
        collected.push({
          line,
          startColumn: node.startPosition.column,
          endColumn: node.endPosition.column,
        })
      })
      collected.sort((a, b) => a.line - b.line)
      return collected
    },
  }
}

/**
 * Standalone helper used by unit tests that want to walk a tree
 * without going through the parser loader.
 */
export function collectReturnRanges(rootNode: Node): readonly LineRange[] {
  const collected: LineRange[] = []
  const seen = new Set<number>()
  walk(rootNode, (node) => {
    if (node.type !== RETURN_STATEMENT_NODE_TYPE) {
      return
    }
    const line = node.startPosition.row
    if (seen.has(line)) {
      return
    }
    seen.add(line)
    collected.push({
      line,
      startColumn: node.startPosition.column,
      endColumn: node.endPosition.column,
    })
  })
  collected.sort((a, b) => a.line - b.line)
  return collected
}

function walk(node: Node, visit: (n: Node) => void): void {
  visit(node)
  let child: Node | null = node.firstChild
  while (child) {
    walk(child, visit)
    child = child.nextSibling
  }
}

export interface ReturnParseResult {
  readonly tree: ReturnType<Parser["parse"]>
  readonly ranges: readonly LineRange[]
}

export async function parseAndExtract(
  parser: Parser,
  source: string,
): Promise<readonly LineRange[]> {
  const tree = parser.parse(source)
  if (!tree) {
    return []
  }
  return collectReturnRanges(tree.rootNode)
}
