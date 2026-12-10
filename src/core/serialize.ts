/**
 * Versioned game-state serialization (M3.6).
 *
 * `serialize` produces a deterministic JSON string. The envelope records the
 * format name, schema version and rule-set version, then the full state:
 * board, turn, counters, captured counts, status and the complete undo
 * history. Functions, class instances and runtime-only objects are never
 * written.
 *
 * `deserialize` never trusts the input. It checks the envelope, every board
 * cell, colours, counters, captured counts, status shape, history ordering,
 * and finally recomputes the status from the restored position. Any mismatch
 * raises `EngineError` instead of returning a plausible-looking state.
 */

import { createGeometry } from './board';
import { EngineError } from './errors';
import { DEFAULT_RULES, RULE_SET_VERSION, type RuleSet } from './rules';
import { statusOf } from './status';
import {
  PIECE,
  type Color,
  type GameState,
  type GameStatus,
  type PieceCode,
  type PositionSnapshot,
  type Square,
} from './types';

export const SERIALIZATION_FORMAT = 'sl-checkers-state';
export const SERIALIZATION_VERSION = 1;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalid(detail: string): never {
  throw new EngineError('INVALID_SERIALIZED_STATE', detail);
}

function encodeStatus(status: GameStatus): unknown {
  if (status.kind === 'win') {
    return { kind: 'win', winner: status.winner, reason: status.reason };
  }
  if (status.kind === 'draw') {
    return { kind: 'draw', reason: status.reason };
  }
  return { kind: 'active' };
}

function encodeSnapshot(snapshot: PositionSnapshot): unknown {
  return {
    board: [...snapshot.board],
    turn: snapshot.turn,
    quietPlies: snapshot.quietPlies,
    ply: snapshot.ply,
    captured: { ivory: snapshot.captured.ivory, ebony: snapshot.captured.ebony },
    status: encodeStatus(snapshot.status),
  };
}

/** Deterministic, versioned JSON representation of a valid engine state. */
export function serialize(state: GameState): string {
  return JSON.stringify({
    format: SERIALIZATION_FORMAT,
    version: SERIALIZATION_VERSION,
    rulesVersion: state.rules.version,
    board: [...state.board],
    turn: state.turn,
    quietPlies: state.quietPlies,
    ply: state.ply,
    captured: { ivory: state.captured.ivory, ebony: state.captured.ebony },
    status: encodeStatus(state.status),
    history: state.history.map(encodeSnapshot),
  });
}

function parseBoard(value: unknown, size: number): readonly PieceCode[] {
  if (!Array.isArray(value)) {
    invalid('board must be an array');
  }
  if (value.length !== size * size) {
    invalid(`board must contain ${size * size} squares`);
  }

  const geometry = createGeometry(DEFAULT_RULES);
  const board: PieceCode[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const cell = value[index];
    if (
      typeof cell !== 'number' ||
      !Number.isInteger(cell) ||
      cell < PIECE.empty ||
      cell > PIECE.ebonyKing
    ) {
      invalid(`invalid piece code at index ${index}`);
    }
    if (cell !== PIECE.empty && !geometry.isPlayable(index as Square)) {
      invalid(`piece on an unplayable square at index ${index}`);
    }
    board.push(cell as PieceCode);
  }
  return Object.freeze(board);
}

function parseColor(value: unknown, field: string): Color {
  if (value !== 'ivory' && value !== 'ebony') {
    invalid(`${field} must be "ivory" or "ebony"`);
  }
  return value;
}

function parseCounter(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    invalid(`${field} must be a non-negative safe integer`);
  }
  return value;
}

function parseCaptured(value: unknown): Readonly<Record<Color, number>> {
  if (!isRecord(value)) {
    invalid('captured must be an object');
  }
  const max = DEFAULT_RULES.pieces.piecesPerPlayer;
  const ivory = parseCounter(value.ivory, 'captured.ivory');
  const ebony = parseCounter(value.ebony, 'captured.ebony');
  if (ivory > max || ebony > max) {
    invalid(`captured counts cannot exceed ${max}`);
  }
  return Object.freeze({ ivory, ebony });
}

function parseStatus(value: unknown): GameStatus {
  if (!isRecord(value)) {
    invalid('status must be an object');
  }
  if (value.kind === 'active') {
    return Object.freeze({ kind: 'active' });
  }
  if (value.kind === 'win') {
    const winner = parseColor(value.winner, 'status.winner');
    if (value.reason !== 'all-captured' && value.reason !== 'no-moves') {
      invalid('status.reason must be "all-captured" or "no-moves"');
    }
    return Object.freeze({ kind: 'win', winner, reason: value.reason });
  }
  if (value.kind === 'draw') {
    if (value.reason !== 'king-only' && value.reason !== 'quiet-moves') {
      invalid('draw reason must be "king-only" or "quiet-moves"');
    }
    return Object.freeze({ kind: 'draw', reason: value.reason });
  }
  return invalid('status.kind must be "active", "win" or "draw"');
}

function parseSnapshot(
  value: unknown,
  size: number,
  rules: RuleSet,
  previousPly: number | null,
  currentPly: number,
): PositionSnapshot {
  if (!isRecord(value)) {
    invalid('history entries must be objects');
  }
  const board = parseBoard(value.board, size);
  const turn = parseColor(value.turn, 'history.turn');
  const quietPlies = parseCounter(value.quietPlies, 'history.quietPlies');
  const ply = parseCounter(value.ply, 'history.ply');
  const captured = parseCaptured(value.captured);
  const status = parseStatus(value.status);

  if (previousPly !== null && ply !== previousPly + 1) {
    invalid('history plies must advance one ply at a time');
  }
  if (ply >= currentPly) {
    invalid('history ply must be older than the current ply');
  }

  const recomputed = statusOf({
    rules,
    board,
    turn,
    quietPlies,
    ply,
    captured,
    status,
    history: Object.freeze([]),
  });
  if (!statusEquals(status, recomputed)) {
    invalid('history status does not match its restored position');
  }

  return Object.freeze({ board, turn, quietPlies, ply, captured, status });
}

function parseHistory(
  value: unknown,
  size: number,
  rules: RuleSet,
  currentPly: number,
): readonly PositionSnapshot[] {
  if (!Array.isArray(value)) {
    invalid('history must be an array');
  }
  const history: PositionSnapshot[] = [];
  let previousPly: number | null = null;
  for (const entry of value) {
    const snapshot = parseSnapshot(entry, size, rules, previousPly, currentPly);
    previousPly = snapshot.ply;
    history.push(snapshot);
  }
  if (history.length > 0) {
    const last = history[history.length - 1];
    if (!last || last.ply !== currentPly - 1) {
      invalid('last history snapshot must be immediately before the current ply');
    }
  }
  return Object.freeze(history);
}

function statusEquals(a: GameStatus, b: GameStatus): boolean {
  if (a.kind !== b.kind) {
    return false;
  }
  if (a.kind === 'win' && b.kind === 'win') {
    return a.winner === b.winner && a.reason === b.reason;
  }
  if (a.kind === 'draw' && b.kind === 'draw') {
    return a.reason === b.reason;
  }
  return true;
}

/**
 * Restore a frozen `GameState` from `serialize` output.
 * Throws `EngineError` for malformed JSON, unknown versions, missing or
 * invalid fields, inconsistent history, or a status that does not match the
 * restored position.
 */
export function deserialize(json: string): GameState {
  if (typeof json !== 'string') {
    invalid('serialized state must be a string');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(json) as unknown;
  } catch {
    invalid('malformed JSON');
  }

  if (!isRecord(parsed)) {
    invalid('serialized state must be an object');
  }
  if (parsed.format !== SERIALIZATION_FORMAT) {
    invalid(`format must be "${SERIALIZATION_FORMAT}"`);
  }
  if (parsed.version !== SERIALIZATION_VERSION) {
    throw new EngineError('UNSUPPORTED_SERIALIZED_VERSION', String(parsed.version));
  }
  if (parsed.rulesVersion !== RULE_SET_VERSION) {
    throw new EngineError('INVALID_RULES_VERSION', String(parsed.rulesVersion));
  }

  const rules: RuleSet = DEFAULT_RULES;
  const size = rules.board.size;
  const board = parseBoard(parsed.board, size);
  const turn = parseColor(parsed.turn, 'turn');
  const quietPlies = parseCounter(parsed.quietPlies, 'quietPlies');
  const ply = parseCounter(parsed.ply, 'ply');
  const captured = parseCaptured(parsed.captured);
  const status = parseStatus(parsed.status);
  const history = parseHistory(parsed.history, size, rules, ply);

  const state: GameState = Object.freeze({
    rules,
    board,
    turn,
    quietPlies,
    ply,
    captured,
    status,
    history,
  });

  if (!statusEquals(status, statusOf(state))) {
    invalid('status does not match the restored position');
  }

  return state;
}
