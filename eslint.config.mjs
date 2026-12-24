import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores([
    "dist/**",
    "dist-e2e/**",
    "src/prototype/**",
    "src/tests/playwright-report/**",
    "src/tests/test-results/**",
  ]),
  js.configs.recommended,
  ...tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  reactRefresh.configs.vite,
  {
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      // This app uses DOM editing refs, not React Compiler. Keep the core Hooks rules.
      "react-hooks/refs": "off",
      "react-hooks/set-state-in-effect": "off",
      // Many route/component helpers legitimately co-export types or context helpers.
      "react-refresh/only-export-components": "off",
      "@typescript-eslint/no-unused-vars": ["error", { ignoreRestSiblings: true }],
    },
  },
  {
    files: ["src/tests/**/*.mjs"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["src/tests/**/*.ts"],
    // Playwright's fixture callback is named `use`; it is not a React Hook.
    rules: { "react-hooks/rules-of-hooks": "off" },
  },
  {
    files: ["src/components/books/editor/useMainEditorState.ts"],
    // Existing editor effects intentionally subscribe to individual state fields.
    rules: { "react-hooks/exhaustive-deps": "off" },
  },
]);
