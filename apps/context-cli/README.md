# Context CLI

A TypeScript CLI tool for reading and processing files based on glob patterns with intelligent ignore functionality.

## Features

- **Glob Pattern Matching**: Read files using powerful glob patterns
- **Smart Ignore Handling**: Automatically respects `.gitignore`, `.npmignore`, and other ignore files
- **Effect-Based Architecture**: Built with Effect for robust error handling and composability
- **Parallel File Reading**: Efficiently processes multiple files concurrently

## Installation

```bash
pnpm install
pnpm build
```

## Usage

```bash
# Read all TypeScript files
context read --patterns "**/*.ts"

# Read multiple patterns
context read --patterns "src/**/*.js" --patterns "tests/**/*.test.js"

# Development mode
pnpm dev read --patterns "**/*.md"
```

## Command Structure

- `context` - Main command (shows usage help)
- `context read --patterns <patterns>` - Read files matching glob patterns

## Architecture

Built using:
- **Effect**: Functional programming framework for TypeScript
- **@effect/cli**: Command-line interface framework
- **fast-glob**: Fast and efficient glob pattern matching
- **ignore**: Gitignore-style pattern filtering

## TODO

- [ ] Integrate tiktoken-js for token counting functionality (lightweight tokenization)
- [ ] Add output formatting options (JSON, plain text, etc.)
- [ ] Implement file size limits and memory management
- [ ] Add configuration file support
- [ ] Enhance error reporting and user feedback

## Development

```bash
# Run in development mode
pnpm dev

# Build for production
pnpm build

# Run tests
pnpm test

# Lint code
pnpm lint
```