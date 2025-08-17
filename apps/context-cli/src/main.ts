#!/usr/bin/env node
import { Args, Command, Options } from "@effect/cli"
import { NodeContext, NodeRuntime } from "@effect/platform-node"
import clipboardy from "clipboardy"
import { Console, Effect, Layer, Option } from "effect"
import { ContextService } from "./services/context/ContextService.js"

// Define arguments that accept multiple glob patterns
const patterns = Args.text({ name: "patterns" }).pipe(
  Args.withDescription("File glob patterns (e.g., '*.ts', 'src/**/*.js', '**/*.md')"),
  Args.repeated
)

// Define an option for custom prompt
const prompt = Options.text("prompt").pipe(
  Options.withAlias("p"),
  Options.withDescription("Custom prompt to include in output"),
  Options.optional
)

// Define a flag for copying to clipboard
const copy = Options.boolean("copy").pipe(
  Options.withAlias("c"),
  Options.withDescription("Copy output to clipboard instead of printing")
)

// Create the main context command
const contextCommand = Command.make(
  "context",
  { copy, patterns, prompt },
  ({ copy, patterns, prompt }) =>
    Effect.gen(function*() {
      // Generate context using ContextService
      const output = yield* ContextService.generateContext({
        patterns,
        ...(Option.isSome(prompt) && { prompt: prompt.value })
      })

      if (copy) {
        // Copy to clipboard and show file count
        yield* Effect.tryPromise(() => clipboardy.write(output))
        const fileCount = (output.match(/<file path=/g) || []).length
        yield* Console.log(`Copied ${fileCount} files to clipboard`)
      } else {
        yield* Console.log(output)
      }
    })
).pipe(
  Command.withDescription(
    `Generate structured context from files using glob patterns

Examples:
  context "*.ts" "src/**/*.js"         # TypeScript and JS files
  context "**/*.md" -p "Summarize docs"  # All markdown files with custom prompt`
  )
)

const cli = Command.run(contextCommand, {
  name: "Context CLI",
  version: "v0.1.0"
})

const AppLayer = Layer.mergeAll(
  ContextService.Default,
  NodeContext.layer
)

cli(process.argv).pipe(
  Effect.provide(AppLayer),
  NodeRuntime.runMain
)
