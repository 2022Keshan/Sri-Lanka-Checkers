import { serialize, deserialize, RULE_SET_VERSION, type GameState } from '@core/index';
import { createGameSession } from './gameSession';
import { isDifficulty, type Difficulty } from '../ai/computer';
import {
  defaults,
  cleanNames,
  validNames,
  parseSettings,
  type Names,
  type Settings,
} from './settings';

export type Mode = 'local' | 'computer' | 'online';
export interface Match {
  mode: Mode;
  difficulty?: Difficulty;
  computerSide?: keyof Names;
  names: Names;
  created: number;
  saved: number;
  engine: GameState;
}
export interface StoragePort {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}
export const gameKey = 'sl.match',
  settingsKey = 'sl.settings';
interface Snapshot {
  ready: boolean;
  match: Match | null;
  settings: Settings;
  gameError: string;
  settingsError: string;
}
export function unfinished(match: Match | null) {
  return match?.engine.status.kind === 'active';
}

// Detect accidental changes even to otherwise valid piece codes. Not authentication.
function checksum(text: string) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}
export function encode(match: Match) {
  const record = { ...match, version: 1, rules: RULE_SET_VERSION, engine: serialize(match.engine) };
  return JSON.stringify({ ...record, check: checksum(JSON.stringify(record)) });
}
export function decode(raw: string): Match {
  const { check, ...v } = JSON.parse(raw);
  if (
    v.version !== 1 ||
    v.rules !== RULE_SET_VERSION ||
    !(v.mode === 'local'
      ? v.difficulty === undefined && v.computerSide === undefined
      : v.mode === 'computer' &&
        isDifficulty(v.difficulty) &&
        (v.computerSide === undefined ||
          v.computerSide === 'ivory' ||
          v.computerSide === 'ebony') &&
        v.names?.[v.computerSide ?? 'ebony'] === 'Computer') ||
    !validNames(v.names) ||
    !Number.isSafeInteger(v.created) ||
    v.created <= 0 ||
    !Number.isSafeInteger(v.saved) ||
    v.saved < v.created ||
    typeof v.engine !== 'string' ||
    checksum(JSON.stringify(v)) !== check
  )
    throw Error('Invalid match');
  const engine = deserialize(v.engine);
  if (engine.history.length !== engine.ply) throw Error('Incomplete history');
  return {
    mode: v.mode,
    ...(v.mode === 'computer'
      ? { difficulty: v.difficulty, computerSide: v.computerSide ?? 'ebony' }
      : {}),
    names: v.names,
    created: v.created,
    saved: v.saved,
    engine,
  };
}

export function createLibrary(storage: StoragePort) {
  let state: Snapshot = {
    ready: false,
    match: null,
    settings: defaults,
    gameError: '',
    settingsError: '',
  };
  const listeners = new Set<() => void>();
  function update(change: Partial<Snapshot>) {
    state = { ...state, ...change };
    listeners.forEach((fn) => fn());
  }
  let loading: Promise<void> | undefined;
  async function read() {
    let settings = defaults,
      match: Match | null = null,
      gameError = '',
      settingsError = '';
    try {
      settings = parseSettings(await storage.getItem(settingsKey));
    } catch {
      settingsError = 'Settings unavailable. Using defaults.';
    }
    try {
      const raw = await storage.getItem(gameKey);
      if (raw !== null) {
        const restored = decode(raw);
        if (unfinished(restored)) match = restored;
      }
    } catch {
      gameError = 'The saved match could not be restored. You can start a new game.';
    }
    update({ ready: true, match, settings, gameError, settingsError });
  }
  // Each key has one writer and at most one waiting revision. Retry failed
  // revisions on the next flush, without re-reading stale disk contents.
  function writer<T>(
    key: string,
    field: 'gameError' | 'settingsError',
    format: (data: T) => string,
  ) {
    let pending: T | undefined;
    let busy: Promise<void> | undefined;
    async function drain() {
      while (pending !== undefined) {
        const value = pending;
        pending = undefined;
        try {
          await storage.setItem(key, format(value));
          update({ [field]: '' });
        } catch {
          if (pending === undefined) {
            pending = value;
            update({
              [field]:
                field === 'gameError'
                  ? 'Save failed. Closing may lose progress or restore an older match.'
                  : 'Settings could not be saved.',
            });
            break;
          }
        }
      }
      busy = undefined;
    }
    return (value?: T) => {
      if (value !== undefined) pending = value;
      if (!busy && pending !== undefined) busy = Promise.resolve().then(drain);
      return busy;
    };
  }
  const game = writer<Match>(gameKey, 'gameError', encode);
  const prefs = writer<Settings>(settingsKey, 'settingsError', JSON.stringify);
  function save(match: Match) {
    update({ match });
    void game(match);
  }
  function start(names: Names, difficulty?: Difficulty, computerSide: keyof Names = 'ebony') {
    const engine = createGameSession().engineState;
    const now = Date.now();
    const players = cleanNames(names);
    save({
      ...(difficulty
        ? {
            mode: 'computer',
            difficulty,
            computerSide,
            names: { ...players, [computerSide]: 'Computer' },
          }
        : { mode: 'local', names: players }),
      created: now,
      saved: now,
      engine,
    });
  }
  function commit(previous: GameState, engine: GameState, restart = false) {
    const m = state.match;
    if (!m || previous !== m.engine || previous === engine) return;
    const saved = Math.max(Date.now(), m.saved);
    save({ ...m, engine, saved, created: restart ? saved : m.created });
  }
  function rename(names: Names) {
    const m = state.match;
    if (!m || !unfinished(m)) return;
    const next = cleanNames(
      m.mode === 'computer' ? { ...names, [m.computerSide ?? 'ebony']: 'Computer' } : names,
    );
    if (next.ivory === m.names.ivory && next.ebony === m.names.ebony) return;
    save({ ...m, names: next, saved: Math.max(Date.now(), m.saved) });
  }
  function configure(value: Settings) {
    const settings: Settings = { version: 1, names: cleanNames(value.names), sound: value.sound };
    update({ settings });
    void prefs(settings);
  }
  return {
    load: () => (loading ??= read()),
    snapshot: () => state,
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    start,
    commit,
    rename,
    configure,
    async flush() {
      await Promise.all([game(), prefs()]);
    },
  };
}
