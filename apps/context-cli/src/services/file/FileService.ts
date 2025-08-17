import { FileSystem, Path } from "@effect/platform"
import { NodeFileSystem, NodePath } from "@effect/platform-node"
import { Effect } from "effect"
import fg from "fast-glob"

export interface FileContent {
  /** Absolute path to the file */
  path: string
  /** UTF-8 contents of the file */
  content: string
}

export interface ReadFilesOptions {
  /** Working directory for pattern evaluation */
  cwd?: string
  /** Array of glob patterns to exclude from results */
  ignore?: Array<string>
}

/**
 * Common ignore patterns that are typically excluded from file operations
 */
export const DEFAULT_IGNORE_PATTERNS = [
  // Version control
  ".git/**",
  ".svn/**",
  ".hg/**",

  // System files
  ".DS_Store",
  "Thumbs.db",
  "*.swp",
  "*.swo",
  "*~",

  // IDEs
  ".idea/**",
  ".vscode/**",

  // Dependencies
  "node_modules/**",
  ".pnpm/**",
  ".yarn/**",

  // Build outputs
  "build/**",
  "dist/**",
  "out/**",
  "**/build/**",
  "**/dist/**",
  "**/out/**",
  ".turbo/**",

  // Logs and temp files
  "*.log",
  "logs/**",
  "*.tsbuildinfo",
  "coverage/**",
  ".nyc_output/**",

  // Environment files
  ".env.local",
  ".env.*.local"
] as const

/**
 * Common ignore files to check for in a directory
 */
export const IGNORE_FILES = [
  ".gitignore",
  ".npmignore",
  ".dockerignore",
  ".eslintignore",
  ".prettierignore"
] as const

/**
 * FileService provides file reading and ignore pattern functionality
 */
export class FileService extends Effect.Service<FileService>()("context-cli/FileService", {
  accessors: true,
  effect: Effect.gen(function*() {
    const fs = yield* FileSystem.FileSystem
    const path = yield* Path.Path

    /**
     * Reads and parses a gitignore-style file, returning the patterns
     */
    const readIgnoreFile = (filePath: string) =>
      Effect.gen(function*() {
        const exists = yield* fs.exists(filePath)
        if (!exists) {
          return []
        }

        const content = yield* fs.readFileString(filePath)

        // Parse patterns (remove comments and empty lines)
        const patterns = content
          .split("\n")
          .map((line) => line.trim())
          .filter((line) => line && !line.startsWith("#"))

        return patterns
      })

    /**
     * Finds the git repository root by walking up the directory tree
     */
    const findGitRoot = (startDir: string) =>
      Effect.gen(function*() {
        let currentDir = path.resolve(startDir)

        while (true) {
          const gitPath = path.join(currentDir, ".git")
          const exists = yield* fs.exists(gitPath)

          if (exists) {
            return currentDir
          }

          const parentDir = path.dirname(currentDir)

          // If we've reached the filesystem root, stop
          if (parentDir === currentDir) {
            return null
          }

          currentDir = parentDir
        }
      })

    /**
     * Loads all ignore patterns from a directory by checking common ignore files
     */
    const loadIgnorePatterns = (directory: string) =>
      Effect.gen(function*() {
        const patterns: Array<string> = []

        // Check each ignore file in the current directory
        for (const ignoreFile of IGNORE_FILES) {
          const filePath = path.join(directory, ignoreFile)
          const filePatterns = yield* readIgnoreFile(filePath)
          for (const pattern of filePatterns) {
            patterns.push(pattern)
          }
        }

        return patterns
      })

    /**
     * Loads ignore patterns from both current directory and git root
     */
    const loadAllIgnorePatterns = (directory: string) =>
      Effect.gen(function*() {
        const allPatterns: Array<string> = []

        // Load patterns from current directory
        const currentDirPatterns = yield* loadIgnorePatterns(directory)
        Array.prototype.push.apply(allPatterns, currentDirPatterns)

        // Find and load patterns from git root (if different from current dir)
        const gitRoot = yield* findGitRoot(directory)
        if (gitRoot && gitRoot !== directory) {
          const gitRootPatterns = yield* loadIgnorePatterns(gitRoot)
          Array.prototype.push.apply(allPatterns, gitRootPatterns)
        }

        return allPatterns
      })

    /**
     * Converts gitignore patterns to glob patterns for use with fast-glob
     */
    const gitignoreToGlobPatterns = (gitignorePatterns: ReadonlyArray<string>): Array<string> => {
      return gitignorePatterns.flatMap((pattern) => {
        // Remove leading slash (gitignore uses / for root, glob doesn't)
        let globPattern = pattern.replace(/^\//, "")

        // If pattern doesn't end with /, it could be a file or directory
        // In gitignore, "node_modules" matches both file and directory
        // In glob, we need to be explicit
        if (!globPattern.endsWith("/") && !globPattern.includes("*")) {
          // Return both the item itself and everything under it
          return [`${globPattern}`, `${globPattern}/**`]
        }

        // Remove trailing slash for glob
        globPattern = globPattern.replace(/\/$/, "")

        // If it was a directory (ended with /), match everything under it
        if (pattern.endsWith("/")) {
          globPattern = `${globPattern}/**`
        }

        return globPattern
      })
    }

    /**
     * Read all files that match the provided glob patterns and return their full contents.
     */
    const readFiles = (patterns: Array<string>, options: ReadFilesOptions = {}) =>
      Effect.gen(function*() {
        // Build ignore patterns
        const ignorePatterns: Array<string> = []

        // Add default ignores
        for (const pattern of DEFAULT_IGNORE_PATTERNS) {
          ignorePatterns.push(pattern)
        }

        // Add explicit ignore patterns
        if (options.ignore) {
          for (const pattern of options.ignore) {
            ignorePatterns.push(pattern)
          }
        }

        // If cwd is provided, try to load gitignore patterns from that directory
        if (options.cwd) {
          const gitignorePatterns = yield* loadAllIgnorePatterns(options.cwd)
          const globPatterns = gitignoreToGlobPatterns(gitignorePatterns)
          for (const pattern of globPatterns) {
            ignorePatterns.push(pattern)
          }
        }

        // Resolve file paths using fast-glob
        const filePaths: Array<string> = yield* Effect.tryPromise(() =>
          fg(patterns, {
            ...(options.cwd && { cwd: options.cwd }),
            ...(ignorePatterns.length > 0 && { ignore: ignorePatterns }),
            absolute: true,
            onlyFiles: true,
            unique: true,
            dot: true // include dotfiles when requested
          })
        )

        // Read each file in parallel and combine with path info
        return yield* Effect.forEach(filePaths, (file) =>
          Effect.gen(function*() {
            const content = yield* fs.readFileString(file, "utf8")
            return {
              path: path.resolve(file),
              content
            }
          }), {
          concurrency: 12
        })
      })

    // Return the service implementation
    return {
      readFiles
    } as const
  }),
  dependencies: [NodeFileSystem.layer, NodePath.layer]
}) {}
