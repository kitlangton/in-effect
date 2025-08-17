import { defineConfig } from "tsup";
import pkg from "./package.json" assert { type: "json" };

export default defineConfig({
  entry: ["src/main.ts"],
  format: ["esm"],
  platform: "node",
  target: "node20",
  clean: true,
  splitting: false,
  
  // Enable TypeScript paths resolution
  tsconfig: "tsconfig.json",

  // Add shebang banner for CLI executability
  banner: { js: '#!/usr/bin/env node' },

  // Externalize all dependencies and problematic transitive deps
  external: [
    ...Object.keys(pkg.dependencies ?? {}),
    // Use regex to match @effect and @effect/* imports
    /^@effect\//,
    // Transitive dependencies that cause issues when bundled
    "yaml"
  ]
});