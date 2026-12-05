const expoConfig = require('eslint-config-expo/flat');

/**
 * Layer boundaries (ADR-003):
 * core must never depend on React, React Native, Expo, state or UI.
 * ui must never depend on state internals; screens get data through props.
 */
const CORE_FORBIDDEN = [
  'react',
  'react/*',
  'react-native',
  'react-native/*',
  'expo',
  'expo-*',
  '@expo/*',
  '@ui/*',
  '@state/*',
  '**/src/ui/**',
  '**/src/state/**',
  '../ui/*',
  '../state/*',
];

module.exports = [
  ...expoConfig,
  {
    ignores: ['dist/**', 'node_modules/**', '.expo/**', 'android/**', 'ios/**', 'coverage/**'],
  },
  {
    files: ['src/core/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: CORE_FORBIDDEN,
              message:
                'src/core must stay pure: no React, React Native, Expo, UI or state imports (ADR-003).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/__tests__/**/*.{ts,tsx}', '**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-imports': 'off',
    },
  },
];
