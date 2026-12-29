import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/cli.ts", "src/action.ts", "src/index.ts"],
  format: ["esm"],
  target: "node24",
  platform: "node",
  dts: true,
  clean: true,
  splitting: false,
  noExternal: ["commander"],
  external: ["playwright-core", "@axe-core/playwright", "axe-core"],
  banner: {
    js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);',
  },
});
