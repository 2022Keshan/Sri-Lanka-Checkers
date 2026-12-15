import {
  checksum,
  decodeHistory,
  encodeHistory,
  historyKey,
  result,
  limit,
  type Result,
} from './history';
import { pathCode } from './replay';
import type { LastMove } from './gameSession';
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
  id?: string;
  finalization?: string | undefined;
  duration?: number;
  paths?: string[];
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
  history: Result[];
  historyError: string;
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
    id: typeof v.id === 'string' && /^[a-z0-9-]{1,100}$/.test(v.id) ? v.id : 'legacy-' + v.created,
    finalization:
      typeof v.finalization === 'string' && v.finalization.length <= 100
        ? v.finalization
        : undefined,
    duration: Number.isSafeInteger(v.duration) && v.duration >= 0 ? v.duration : 0,
    paths:
      Array.isArray(v.paths) &&
      v.paths.length === engine.ply &&
      v.paths.every((p: unknown) => typeof p === 'string')
        ? v.paths
        : [],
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

export function createLibrary(storage: StoragePort, clock = () => performance.now()) {
  let state: Snapshot = {
    history: [],
    historyError: '',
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
    let terminal: Match | undefined;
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
        else if (restored.finalization) {
          terminal = restored;
          receipt = restored.finalization;
        }
      }
    } catch {
      gameError = 'The saved match could not be restored. You can start a new game.';
    }
    try {
      const rawHistory = await storage.getItem(historyKey);
      let history: Result[];
      try {
        history = decodeHistory(rawHistory);
        // A receipt survives intentional removal of the result. Never infer a
        // pending write from a missing row in an older, unmarked terminal save.
        const committed = rawHistory === null ? undefined : JSON.parse(rawHistory).receipt;
        receipt = terminal?.finalization ?? committed;
        if (terminal && terminal.finalization !== committed) {
          const recovered = result(terminal);
          if (recovered) {
            history = merge([recovered], history);
            void archive(history);
          }
        }
      } catch {
        history = [];
        update({ historyError: 'History data was damaged.' });
      }
      update({ history: history.filter((r) => r.id !== match?.id) });
      if (history.length !== state.history.length) void archive(state.history);
    } catch {
      update({ historyError: 'History could not be loaded.' });
      unread = true;
      if (match?.id) removed.add(match.id);
    }
    update({ ready: true, match, settings, gameError, settingsError });
  }
  // Each key has one writer and at most one waiting revision. Retry failed
  // revisions on the next flush, without re-reading stale disk contents.
  function writer<T>(
    key: string,
    field: 'historyError' | 'gameError' | 'settingsError',
    format: (data: T) => string,
  ) {
    let pending: T | undefined;
    let busy: Promise<void> | undefined;
    async function drain() {
      while (pending !== undefined) {
        const value = pending;
        pending = undefined;
        try {
          if (field === 'historyError' && unread) {
            const raw = await storage.getItem(historyKey);
            if (!unread) continue; // Clear won while the recovery read was pending.
            let old: Result[];
            try {
              old = decodeHistory(raw);
            } catch {
              old = [];
            }
            const history = merge(
              state.history,
              old.filter((r) => !removed.has(r.id)),
            );
            unread = false;
            update({ history });
            void archive(history);
            continue;
          }
          await storage.setItem(key, format(value));
          update({ [field]: '' });
        } catch {
          if (pending === undefined) {
            pending = value;
            update({
              [field]:
                field === 'historyError'
                  ? 'History could not be saved.'
                  : field === 'gameError'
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

  let unread = false;
  const removed = new Set<string>();
  let receipt: string | undefined;
  const archive = writer<Result[]>(historyKey, 'historyError', (rows) =>
    encodeHistory(rows, receipt),
  );
  function merge(fresh: Result[], old: Result[]) {
    const ids = new Set(fresh.map((r) => r.id));
    return [...fresh, ...old.filter((r) => !ids.has(r.id))]
      .sort((a, b) => b.finished - a.finished)
      .slice(0, limit);
  }
  function replaceHistory(history: Result[]) {
    update({ history });
    void archive(history);
  }
  function remove(id: string) {
    if (unread) removed.add(id);
    replaceHistory(state.history.filter((r) => r.id !== id));
  }
  function clear() {
    unread = false;
    replaceHistory([]);
  }
  let since: number | null = null,
    visible = false;
  function elapsed(m: Match) {
    const now = clock(),
      delta = since === null ? 0 : Math.max(0, Math.round(now - since));
    since = visible ? now : null;
    return (m.duration ?? 0) + delta;
  }
  function active(open: boolean) {
    if (open === visible) return;
    visible = open;
    const m = state.match;
    if (!m || !unfinished(m)) return;
    if (open) since = clock();
    else save({ ...m, duration: elapsed(m), saved: Math.max(Date.now(), m.saved) });
  }
  function identity() {
    return {
      id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + '-' + ++serial,
      duration: 0,
      paths: [],
    };
  }
  let serial = 0;
  function save(match: Match) {
    update({ match });
    void game(match);
  }
  function start(names: Names, difficulty?: Difficulty, computerSide: keyof Names = 'ebony') {
    const engine = createGameSession().engineState;
    const now = Date.now();
    const players = cleanNames(names);
    if (visible) since = clock();
    save({
      ...(difficulty
        ? {
            mode: 'computer',
            difficulty,
            computerSide,
            names: { ...players, [computerSide]: 'Computer' },
          }
        : { mode: 'local', names: players }),
      ...identity(),
      created: now,
      saved: now,
      engine,
    });
  }
  function commit(previous: GameState, engine: GameState, restart = false, last?: LastMove | null) {
    const m = state.match;
    if (!m || previous !== m.engine || previous === engine) return;
    const saved = Math.max(Date.now(), m.saved);

    const paths = (m.paths ?? []).slice(0, engine.ply);
    if (last && engine.ply === previous.ply + 1) {
      while (paths.length < previous.ply) paths.push('');
      paths.push(pathCode(last));
    }
    const next = {
      ...m,
      duration: elapsed(m),
      paths,
      engine,
      saved,
      ...(restart ? { ...identity(), created: saved } : {}),
    };
    // Each re-finish after Undo gets a different receipt even for the same match.
    next.finalization = engine.status.kind === 'active' ? undefined : identity().id;
    if (next.finalization) {
      since = null;
      receipt = next.finalization;
    }
    save(next);
    if (!restart && previous.status.kind !== 'active' && m.id) remove(m.id);
    const row = result(next);
    if (row) replaceHistory(merge([row], state.history));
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
    const settings: Settings = { ...value, version: 1, names: cleanNames(value.names) };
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
    active,
    remove,
    clear,
    start,
    commit,
    rename,
    configure,
    async flush() {
      await Promise.all([game(), prefs(), archive()]);
    },
  };
}
