import { RULE_SET_VERSION, colorOf, statusOf, type Color, type GameState } from '@core/index';
import { isDifficulty, type Difficulty } from '../ai/computer';
import { validNames, type Names } from './settings';
import type { Match } from './persistence';
import { pack } from './replay';

export const historyKey = 'sl.history';
export const limit = 200;
export interface Result {
  id: string;
  mode: 'computer' | 'local';
  difficulty: Difficulty | null;
  computer: Color | null;
  names: Names;
  created: number;
  finished: number;
  duration: number;
  turns: number;
  winner: Color | null;
  reason: Exclude<GameState['status'], { kind: 'active' }>['reason'];
  rules: string;
  remaining: Record<Color, number>;
  captured: Record<Color, number>;
  replay: string | null;
}
export function checksum(text: string) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}
export function outcome(engine: GameState) {
  const status = statusOf(engine);
  if (status.kind === 'active') return null;
  const remaining = { ivory: 0, ebony: 0 };
  for (const p of engine.board) {
    const side = colorOf(p);
    if (side) remaining[side]++;
  }
  return {
    turns: engine.ply,
    winner: status.kind === 'win' ? status.winner : null,
    reason: status.reason,
    remaining,
    captured: engine.captured,
  };
}
export function result(m: Match): Result | null {
  if (!m.id || m.mode === 'online' || m.engine.status.kind === 'active') return null;
  const end = outcome(m.engine);
  if (!end) return null;
  return {
    ...end,
    id: m.id,
    mode: m.mode,
    names: m.names,
    computer: m.computerSide ?? null,
    difficulty: m.difficulty ?? null,
    created: m.created,
    finished: m.saved,
    duration: m.duration ?? 0,
    rules: RULE_SET_VERSION,
    replay: pack(m.engine, m.paths),
  };
}
const side = (v: unknown) => v === 'ivory' || v === 'ebony';
const count = (v: number) => Number.isSafeInteger(v) && v >= 0;
const pieces = (v: Result['remaining']) =>
  count(v.ivory) && count(v.ebony) && v.ivory <= 30 && v.ebony <= 30;
function valid(v: Result) {
  return (
    typeof v.id === 'string' &&
    v.id.length > 0 &&
    v.id.length <= 100 &&
    v.rules === RULE_SET_VERSION &&
    validNames(v.names) &&
    (v.mode === 'local'
      ? v.computer === null && v.difficulty === null
      : v.mode === 'computer' &&
        side(v.computer) &&
        isDifficulty(v.difficulty) &&
        v.names[v.computer] === 'Computer') &&
    count(v.created) &&
    v.created > 0 &&
    count(v.finished) &&
    v.finished >= v.created &&
    v.finished <= 8640000000000000 &&
    count(v.duration) &&
    count(v.turns) &&
    v.turns > 0 &&
    pieces(v.remaining) &&
    pieces(v.captured) &&
    (v.winner === null
      ? ['king-only', 'quiet-moves'].includes(v.reason)
      : side(v.winner) && ['all-captured', 'no-moves'].includes(v.reason))
  );
}
export function encodeHistory(list: Result[], receipt?: string) {
  return JSON.stringify({
    version: 1,
    receipt,
    records: list.map(({ replay, ...item }) => ({
      item,
      check: checksum(JSON.stringify(item)),
      replay,
      digest: checksum(replay ?? ''),
    })),
  });
}
export function decodeHistory(raw: string | null): Result[] {
  if (raw === null) return [];
  const data = JSON.parse(raw);
  if (data.version !== 1 || !Array.isArray(data.records)) throw Error('Invalid history');
  const seen = new Set<string>(),
    list: Result[] = [];
  for (const row of data.records) {
    try {
      const { item, check, replay, digest } = row;
      const text = JSON.stringify(item);
      if (text.length > 1100 || checksum(text) !== check || !valid(item) || seen.has(item.id))
        continue;
      seen.add(item.id);
      list.push({
        ...item,
        replay:
          typeof replay === 'string' && replay.length <= 6000 && checksum(replay) === digest
            ? replay
            : null,
      });
    } catch {
      /* Isolate malformed rows. */
    }
  }
  return list.sort((a, b) => b.finished - a.finished).slice(0, limit);
}
