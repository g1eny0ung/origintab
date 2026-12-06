import typescriptParser from '@typescript-eslint/parser'
import checkFile from 'eslint-plugin-check-file'
import svelteParser from 'svelte-eslint-parser'

export default [
  { ignores: ['.wxt/', 'coverage/', 'dist/'] },
  {
    files: ['src/**/*.{svelte,ts}', '**/*.test.ts'],
    plugins: { 'check-file': checkFile },
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'IfStatement > :not(BlockStatement).consequent',
          message: 'Use braces for if bodies.',
        },
        {
          selector: 'IfStatement > :not(BlockStatement, IfStatement).alternate',
          message: 'Use braces for else bodies.',
        },
      ],
      'check-file/filename-naming-convention': [
        'error',
        {
          'src/**/*.svelte': 'PASCAL_CASE',
          'src/utils/**/*.ts': '[a-z]*([a-zA-Z0-9])?(.svelte)',
        },
      ],
      'check-file/folder-match-with-fex': [
        'error',
        { '*.test.ts': 'tests/**/' },
      ],
    },
  },
  {
    files: ['src/**/*.ts', '**/*.test.ts'],
    languageOptions: { parser: typescriptParser },
  },
  {
    files: ['src/**/*.svelte'],
    languageOptions: {
      parser: svelteParser,
      parserOptions: { parser: typescriptParser },
    },
  },
]
