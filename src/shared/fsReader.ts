import { readFile } from "node:fs/promises"

/**
 * Minimal file reader interface used by the parser loader. Accepts
 * a plain string path so the loader itself can stay free of the
 * `vscode` module. In production we adapt from `vscode.Uri`; in unit
 * tests we pass a path directly.
 */
export interface FsReader {
  readFile(path: string): Promise<Uint8Array>
}

export function createNodeFsReader(): FsReader {
  return {
    async readFile(path: string): Promise<Uint8Array> {
      const fileBuffer = await readFile(path)
      return new Uint8Array(fileBuffer.buffer, fileBuffer.byteOffset, fileBuffer.byteLength)
    },
  }
}

export function isNodeEnvironment(): boolean {
  return typeof process !== "undefined" && Boolean(process.versions?.node)
}
