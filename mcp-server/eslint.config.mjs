// T-24. typescript-eslint 8.76.0 (latest) refuses to load under TypeScript 7 ("does not support TS 7.0"),
// so the nearest working setup is ESLint's recommended set applied to the JavaScript that tsc emits.
// Type-level checks are tsc's job (strict mode, run by `npm run build`). See
// pipeline/decisions/migration-java21-react-decisions.md.
import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["node_modules/**", "captures/**"] },
  js.configs.recommended,
  { files: ["dist/**/*.js"], languageOptions: { ecmaVersion: 2022, sourceType: "module", globals: globals.node } },
];
