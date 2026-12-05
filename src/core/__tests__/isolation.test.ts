import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const CORE_DIR = join(__dirname, '..');
const FORBIDDEN = /from\s+['"](react|react-native|expo|expo-[^'"]*|@expo\/[^'"]*|@ui\/[^'"]*|@state\/[^'"]*)['"]/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      return entry.name === '__tests__' ? [] : sourceFiles(join(dir, entry.name));
    }
    return entry.name.endsWith('.ts') || entry.name.endsWith('.tsx') ? [join(dir, entry.name)] : [];
  });
}

describe('src/core purity (ADR-003)', () => {
  it('imports nothing from React, React Native, Expo, UI or state', () => {
    const offenders = sourceFiles(CORE_DIR).filter((file) =>
      FORBIDDEN.test(readFileSync(file, 'utf8')),
    );

    expect(offenders).toEqual([]);
  });
});
