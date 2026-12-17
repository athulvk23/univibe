// Strict check for the async data layer: every DB/helper promise must be awaited and never used as a boolean.
// Run with: npm run lint:async
import tseslint from "typescript-eslint";
import nextPlugin from "@next/eslint-plugin-next";
export default tseslint.config({
  files: ["src/**/*.{ts,tsx}"],
  languageOptions: { parser: tseslint.parser, parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
  plugins: { "@typescript-eslint": tseslint.plugin, "@next/next": nextPlugin },
  rules: {
    "@typescript-eslint/no-floating-promises": "error",
    "@typescript-eslint/no-misused-promises": ["error", { checksVoidReturn: false }],
    "@typescript-eslint/await-thenable": "error",
  },
});
