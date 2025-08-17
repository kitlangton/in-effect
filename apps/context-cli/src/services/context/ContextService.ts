import { Effect } from "effect"
import { FileService } from "../file/FileService.js"
import { formatContextOutputAsXml } from "./xml.js"

export interface GenerateContextOptions {
  /** Glob patterns to read files from */
  patterns: Array<string>
  /** Optional prompt to include in output */
  prompt?: string
}

/**
 * ContextService generates formatted context from files
 */
export class ContextService extends Effect.Service<ContextService>()("context-cli/ContextService", {
  accessors: true,
  effect: Effect.gen(function*() {
    const fileService = yield* FileService
    /**
     * Generate context from patterns and format as XML
     */
    const generateContext = (options: GenerateContextOptions) =>
      Effect.gen(function*() {
        // Read files using FileService, automatically loading ignore files
        const files = yield* fileService.readFiles(options.patterns, { cwd: process.cwd() })

        // Format as XML with optional prompt
        return formatContextOutputAsXml(files, options.prompt)
      })

    // Return the service implementation
    return {
      generateContext
    } as const
  }),
  dependencies: [FileService.Default]
}) {}
