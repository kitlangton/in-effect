import { NodeFileSystem, NodePath } from "@effect/platform-node"
import { describe, expect, it } from "@effect/vitest"
import { Effect, Layer } from "effect"
import { withTestDirectory } from "../../test-helpers/testDirectory.js"
import { ContextService } from "./ContextService.js"

const TestLayer = Layer.mergeAll(
  NodeFileSystem.layer,
  NodePath.layer,
  ContextService.Default
)

describe("ContextService", () => {
  it.scoped("generates context for a single file", () =>
    Effect.gen(function*() {
      yield* withTestDirectory(["src/main.ts"])

      const result = yield* ContextService.generateContext({
        patterns: ["src/main.ts"]
      })

      expect(result).toContain("<files>")
      expect(result).toContain("</files>")
      expect(result).toContain("/src/main.ts\"")
      expect(result).toContain("// File: src/main.ts")
      expect(result).not.toContain("<prompt>")
    }).pipe(
      Effect.provide(TestLayer)
    ))

  it.scoped("generates context for multiple files", () =>
    Effect.gen(function*() {
      yield* withTestDirectory([
        "src/index.ts",
        "src/utils.ts",
        "lib/helper.ts"
      ])

      const result = yield* ContextService.generateContext({
        patterns: ["**/*.ts"]
      })

      expect(result).toContain("/src/index.ts\"")
      expect(result).toContain("/src/utils.ts\"")
      expect(result).toContain("/lib/helper.ts\"")
      expect(result).toContain("// File: src/index.ts")
      expect(result).toContain("// File: src/utils.ts")
      expect(result).toContain("// File: lib/helper.ts")
    }).pipe(
      Effect.provide(TestLayer)
    ))

  it.scoped("includes prompt when provided", () =>
    Effect.gen(function*() {
      yield* withTestDirectory(["app.js"])

      const testPrompt = "Please analyze this Express application for security vulnerabilities"

      const result = yield* ContextService.generateContext({
        patterns: ["app.js"],
        prompt: testPrompt
      })

      expect(result).toContain("<prompt>")
      expect(result).toContain(testPrompt)
      expect(result).toContain("</prompt>")
      expect(result).toContain("/app.js\"")
      expect(result).toContain("const app = require(&apos;express&apos;)();")
    }).pipe(
      Effect.provide(TestLayer)
    ))

  it.scoped("handles empty file list gracefully", () =>
    Effect.gen(function*() {
      yield* withTestDirectory([])

      const result = yield* ContextService.generateContext({
        patterns: ["**/*.nonexistent"]
      })

      expect(result).toContain("<files>")
      expect(result).toContain("</files>")
      expect(result).not.toContain("path=")
    }).pipe(
      Effect.provide(TestLayer)
    ))

  it.scoped("respects glob patterns correctly", () =>
    Effect.gen(function*() {
      yield* withTestDirectory([
        "src/main.ts",
        "src/main.js",
        "src/styles.css",
        "test/main.test.ts",
        "test/main.test.js",
        "docs/README.md",
        "config.json"
      ])

      const result = yield* ContextService.generateContext({
        patterns: ["src/**/*.{ts,js}", "*.json"]
      })

      expect(result).toContain("/src/main.ts\"")
      expect(result).toContain("/src/main.js\"")
      expect(result).toContain("/config.json\"")
      expect(result).not.toContain("styles.css")
      expect(result).not.toContain("test/")
      expect(result).not.toContain("README.md")
    }).pipe(
      Effect.provide(TestLayer)
    ))

  it.scoped("properly escapes XML special characters in content", () =>
    Effect.gen(function*() {
      yield* withTestDirectory(["special.xml"])

      const result = yield* ContextService.generateContext({
        patterns: ["special.xml"]
      })

      expect(result).toContain("&lt;tag")
      expect(result).toContain("&gt;")
      expect(result).toContain("&amp;")
      expect(result).toContain("&lt;/tag&gt;")
    }).pipe(
      Effect.provide(TestLayer)
    ))

  it.scoped("maintains file order in output", () =>
    Effect.gen(function*() {
      yield* withTestDirectory(["a.txt", "b.txt", "c.txt"])

      const result = yield* ContextService.generateContext({
        patterns: ["*.txt"]
      })

      const pathMatches = [...result.matchAll(/path="([^"]+)"/g)]
      const paths = pathMatches.map((match) => match[1])

      expect(paths[0]).toMatch(/\/a\.txt$/)
      expect(paths[1]).toMatch(/\/b\.txt$/)
      expect(paths[2]).toMatch(/\/c\.txt$/)
    }).pipe(
      Effect.provide(TestLayer)
    ))
})
