import { Path } from "@effect/platform"
import { NodeFileSystem, NodePath } from "@effect/platform-node"
import { describe, expect, it } from "@effect/vitest"
import { Effect, Layer } from "effect"
import { createTestFiles, createTestFileStructure } from "../../test-helpers/fileHelpers.js"
import { type FileContent, FileService } from "./FileService.js"

const TestLayer = Layer.mergeAll(
  NodeFileSystem.layer,
  NodePath.layer,
  FileService.Default
)

describe("FileService", () => {
  it.scoped("reads all files that match the provided glob patterns", () =>
    Effect.gen(function*() {
      const path = yield* Path.Path

      // Create test file structure
      const testFiles = createTestFiles([
        "a.txt",
        "b.md",
        "nested/c.txt"
      ])

      const tmpDir = yield* createTestFileStructure(testFiles, {
        prefix: "FileService-test-"
      })

      // Run service
      const results = yield* FileService.readFiles(["**/*.txt"], { cwd: tmpDir })

      // Expect only .txt files returned
      const expectedPaths = [
        path.resolve(tmpDir, "a.txt"),
        path.resolve(tmpDir, "nested/c.txt")
      ]

      expect(results.map((r: FileContent) => r.path).sort()).toEqual(expectedPaths.sort())
      expect(results.map((r: FileContent) => r.content).sort()).toEqual(["file-0", "file-2"].sort())
    }).pipe(
      Effect.provide(TestLayer)
    ))

  it("respects ignore patterns", () =>
    Effect.gen(function*() {
      const path = yield* Path.Path

      // Create test file structure
      const testFiles = createTestFiles([
        "src/index.js",
        "src/test.js",
        "src/utils.js",
        "test/index.test.js",
        "test/utils.test.js",
        "dist/index.js",
        "node_modules/package/index.js"
      ])

      const tmpDir = yield* createTestFileStructure(testFiles, {
        prefix: "FileService-ignore-test-"
      })

      // Run service with ignore patterns
      const results = yield* FileService.readFiles(["**/*.js"], {
        cwd: tmpDir,
        ignore: ["node_modules/**", "dist/**", "**/*.test.js"]
      })

      // Expect only non-ignored files
      const expectedPaths = [
        path.resolve(tmpDir, "src/index.js"),
        path.resolve(tmpDir, "src/test.js"),
        path.resolve(tmpDir, "src/utils.js")
      ]

      expect(results.map((r: FileContent) => r.path).sort()).toEqual(expectedPaths.sort())
    }).pipe(
      Effect.provide(TestLayer)
    ))

  it("respects ignore patterns from git root when running in subdirectory", () =>
    Effect.gen(function*() {
      const path = yield* Path.Path

      // Create test file structure with a git root ignore
      const testFiles = createTestFiles([
        ".git/HEAD", // mark git repo
        ".gitignore", // we will overwrite content below
        "nested/good.ts",
        "nested/file.generated.ts"
      ])

      // Ensure .gitignore has content that ignores *.generated.ts files
      testFiles.find((f) => f.path === ".gitignore")!.content = "*.generated.ts\n"

      const tmpDir = yield* createTestFileStructure(testFiles, {
        prefix: "FileService-git-root-ignore-test-"
      })

      // Run service with cwd inside nested directory
      const nestedDir = path.join(tmpDir, "nested")
      const results = yield* FileService.readFiles(["**/*.ts"], {
        cwd: nestedDir
      })

      // Expect only the non-ignored file
      const expectedPaths = [
        path.resolve(nestedDir, "good.ts")
      ]

      expect(results.map((r: FileContent) => r.path)).toEqual(expectedPaths)
    }).pipe(
      Effect.provide(TestLayer)
    ))
})
