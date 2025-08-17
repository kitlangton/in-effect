import { FileSystem } from "@effect/platform"
import { Effect } from "effect"

/**
 * Creates a test directory with the specified files and changes to that directory.
 * Files are created with default content based on their path.
 * Automatically restores the original directory when the scope ends.
 */
export const withTestDirectory = (filePaths: ReadonlyArray<string>) =>
  Effect.gen(function*() {
    const fs = yield* FileSystem.FileSystem
    const originalCwd = process.cwd()

    // Create temp directory
    const tmpDir = yield* fs.makeTempDirectoryScoped()

    // Create files with default content based on path
    yield* Effect.forEach(
      filePaths,
      (filePath) => {
        const fullPath = `${tmpDir}/${filePath}`
        const dir = fullPath.substring(0, fullPath.lastIndexOf("/"))

        return Effect.gen(function*() {
          // Create directory if needed
          if (dir && dir !== tmpDir) {
            yield* fs.makeDirectory(dir, { recursive: true })
          }

          // Write file with content based on its path
          const content = filePath.includes(".xml")
            ? `<tag attr="value">Content with & and < > characters</tag>`
            : filePath.includes(".js")
            ? `const app = require('express')();`
            : `// File: ${filePath}\nexport const value = "${filePath}";`

          yield* fs.writeFileString(fullPath, content)
        })
      },
      { concurrency: "unbounded" }
    )

    // Change to temp directory
    process.chdir(tmpDir)

    // Ensure we restore the original directory when scope ends
    yield* Effect.addFinalizer(() => Effect.sync(() => process.chdir(originalCwd)))

    return tmpDir
  })
