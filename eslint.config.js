import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import globals from 'globals';

export default tseslint.config(
  { ignores: ['.claude', '.impeccable', 'dist', 'coverage', 'playwright-report', 'test-results', 'node_modules', 'research_notes', 'reports'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks, 'jsx-a11y': jsxA11y },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.flatConfigs.strict.rules,
      // CA8: el nombre y todo texto se renderizan como texto, nunca como HTML.
      'no-restricted-syntax': [
        'error',
        { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: 'Prohibido (CA8).' },
        { selector: "MemberExpression[property.name=/^(innerHTML|outerHTML)$/]", message: 'Prohibido (CA8).' },
        { selector: "CallExpression[callee.property.name='insertAdjacentHTML']", message: 'Prohibido (CA8).' },
      ],
    },
  },
  {
    // R10: el dominio es puro. Sin reloj, sin azar global y sin importar UI ni infra.
    files: ['src/domain/**/*.ts'],
    ignores: ['src/domain/**/*.test.ts'],
    rules: {
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'fetch'],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Usa el PRNG con semilla (R10).' },
        { object: 'Date', property: 'now', message: 'El dominio no lee el reloj (R10).' },
      ],
      'no-restricted-imports': ['error', { patterns: ['**/ui/**', '**/infra/**', 'react', 'react-dom'] }],
    },
  },
);
