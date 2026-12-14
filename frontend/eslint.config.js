import js from '@eslint/js';
import globals from 'globals';

// typescript-eslint does not load under TypeScript 7 (see pipeline/decisions), so, as in
// mcp-server, ESLint 10 recommended rules run on the JavaScript that `tsc -p tsconfig.lint.json`
// emits into .lint-out. Type checking stays with `tsc --strict` (npm run build).
// The emitted JSX is plain JavaScript (react/jsx-runtime calls), so the ban below matches the
// property name in the emitted props object and in any member access or string key.
const BAN_RAW_HTML = 'dangerouslySetInnerHTML is banned (SEC-6): render JSX, never inject an HTML string.';

export default [
  { ignores: ['dist/**', 'node_modules/**'] },
  js.configs.recommended,
  {
    files: ['.lint-out/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser }
    },
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: "Identifier[name='dangerouslySetInnerHTML']", message: BAN_RAW_HTML },
        { selector: "Literal[value='dangerouslySetInnerHTML']", message: BAN_RAW_HTML },
        { selector: "JSXIdentifier[name='dangerouslySetInnerHTML']", message: BAN_RAW_HTML }
      ]
    }
  }
];
