export interface ExtensionExports {
  /**
   * Returns the 0-based line numbers that currently have a return
   * gutter icon applied in the active editor. Returns an empty array
   * if the active editor is not a supported language or has no
   * `return` statements.
   */
  getActiveReturnLineNumbers(): readonly number[]

  /**
   * Test-only API: returns the 0-based line numbers for a specific
   * document URI. Used by integration tests in the Extension Host.
   */
  __test__getActiveReturnLineNumbersForDocument(uriString: string): Promise<readonly number[]>
}
