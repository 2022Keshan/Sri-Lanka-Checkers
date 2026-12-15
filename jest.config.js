/**
 * Two projects (ADR-006):
 *  - core: plain Node + TypeScript only. React Native is not resolvable here,
 *    so an accidental import fails the run.
 *  - ui:   jest-expo, React Native Testing Library.
 */
module.exports = {
  // Bound simultaneous Expo renderer cold starts on memory-constrained hosts.
  maxWorkers: 2,
  projects: [
    {
      displayName: 'core',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/src/core/**/__tests__/**/*.test.ts'],
      transform: {
        '^.+\\.tsx?$': [
          'babel-jest',
          {
            presets: [
              ['@babel/preset-env', { targets: { node: 'current' } }],
              ['@babel/preset-typescript', { allExtensions: true, isTSX: true }],
            ],
          },
        ],
      },
      moduleNameMapper: {
        '^@core/(.*)$': '<rootDir>/src/core/$1',
      },
    },
    {
      displayName: 'ui',
      preset: 'jest-expo',
      testMatch: ['<rootDir>/src/ui/**/__tests__/**/*.test.tsx', '<rootDir>/src/state/**/__tests__/**/*.test.ts'],
      moduleNameMapper: {
        '^@ui/(.*)$': '<rootDir>/src/ui/$1',
        '^@theme/(.*)$': '<rootDir>/src/theme/$1',
        '^@state/(.*)$': '<rootDir>/src/state/$1',
        '^@core/(.*)$': '<rootDir>/src/core/$1',
      },
    },
  ],
};
