# Effect Time Monorepo

This is a TypeScript monorepo using pnpm workspaces, turbo for build orchestration, and tsup for bundling.

## Structure

```
├── apps/
│   └── context-cli/          # CLI application
├── tsconfig.base.json       # Base TypeScript config
├── turbo.json              # Turbo build configuration
└── package.json            # Root package with scripts
```

## Development Commands

### Building

- `pnpm build` - Build all packages via turbo
- `pnpm -r exec tsc -b --clean` - Clean TypeScript composite cache

### Development

- `pnpm dev` - Run all packages in dev mode (parallel)
- `cd apps/context-cli && pnpm dev` - Run CLI in dev mode with tsx

### Testing & Linting

- `pnpm test` - Run tests across all packages
- `pnpm lint` - Run linting across all packages

## TypeScript Configuration

The monorepo uses TypeScript project references with composite builds:

- **tsconfig.base.json**: Shared compiler options, paths mapping
- **Individual tsconfig.json**: Each package has `composite: true`, `rootDir: "./src"`, `outDir: "./dist"`

## Key Features

- **Pure ESM**: All packages use `"type": "module"`
- **tsx Development**: CLI runs directly from TypeScript source in dev mode
- **Turbo Caching**: Build outputs are cached for faster rebuilds

## CLI Usage

```bash
cd apps/context-cli && pnpm dev --help
```
