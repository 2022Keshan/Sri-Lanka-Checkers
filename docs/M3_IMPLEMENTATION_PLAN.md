# M3 Implementation Plan — Core Engine

Status: **Approved 2026-12-08. M3.1 through M3.6 complete and approved; M3.7 implemented, awaiting final approval.**
Author: Project Architect
Date: 2026-12-08
Inputs: `docs/GAME_RULES.md` v1.0.0, `DEFAULT_RULES` in `src/core/rules.ts`, `docs/PROJECT_ARCHITECTURE.md`, `docs/DEVELOPMENT_ROADMAP.md`
Blocks: M4 (board and interaction)
M3.1 (types, board, coordinates, initial state), M3.2 (man steps, single captures, compulsory filter), M3.3 (capture chains and promotion timing), M3.4 (flying kings), M3.5 (apply, undo, status, typed errors) and M3.6 (serialization, move keys and public API) are complete and committed to `develop`. M3.7 (scenario, perft, simulation, performance and coverage validation) is implemented and awaits final approval. No dependency has been added and no production engine behaviour changed in M3.7.

## 1. Objective

Deliver a pure TypeScript engine that, given a `GameState`, produces every legal move and applies one move to a new state, with no React, React Native, Expo or platform API anywhere in `src/core`. Every rule decision is read from the approved `RuleSet` v1.0.0.

Success means a reviewer can play complete games through the engine API in plain Node, and the UI in M4 only has to draw the state and forward taps.

## 2. Approved rules the engine must express

| Rule | Value | Engine consequence |
|---|---|---|
| Board | 12×12, 72 dark squares | Geometry and parity |
| Pieces | 30 each, five rows, two empty middle rows | Initial state |
| Men step | One square diagonally forward | Quiet-move generation |
| Men capture | Forward and backward | Capture directions differ from step directions |
| Compulsory capture | Yes | Any capture filters out all quiet moves |
| Longest chain | Not required | Player may choose a shorter sequence |
| Chain | Must be completed | DFS until no further jump |
| Captured pieces | Removed at end of chain, never jumped twice | Terminal removal, captured squares blocked mid-chain |
| Promotion | Only if the turn ends on the last row | No mid-chain king |
| King | Flying, captures at distance, may turn after every jump | Ray scanning with direction change |
| Loss | No pieces, or no legal move | Status after each move |
| Draw | 25 quiet moves per side, or only kings left | `quietPlies` counter and material check |
| First move | Bottom player (ivory) | Initial turn |

Rules **not** in v1 and therefore not implemented: threefold repetition, clocks, material draws other than king-only, optional variants.

## 3. Coordinates and board representation

### 3.1 Indexing

- Flat array of 144 cells, `index = row * 12 + col`, row 0 at the top (ebony's back row), row 11 at the bottom (ivory's back row).
- Playable squares: dark squares only. With the approved orientation (main diagonal bottom-right to top-left, R19) the bottom-right corner `(11,11)` is playable, so **`(row + col) % 2 === 0` is playable**. This yields exactly 72 squares: 30 strictly above the main diagonal, 30 strictly below, and 12 on the diagonal itself.
- Algebraic name: column letter `a`–`l` left to right from ivory's seat, rank `1` at row 11 up to rank `12` at row 0. `name = file + rank`; `rank = 12 - row`, `file = col`.
  - `(11,0)` = `a1` (ivory's left back corner), `(0,11)` = `l12` (ebony's right back corner).
- The parity and letter mapping are geometry fixed by R1 and R19, not new rules. No numeric board constant is written into logic: the engine reads `rules.board.size`.

Why a full 144-cell array rather than 72 compact cells: simpler debugging, trivial serialization, and the cost is irrelevant at this size (the architecture already chose it). Off-board neighbours are detected by index arithmetic, and parity is checked before use.

### 3.2 Piece encoding

| Code | Piece |
|---|---|
| `0` | empty |
| `1` | ivory man |
| `2` | ivory king |
| `3` | ebony man |
| `4` | ebony king |

A `PieceCode` union type makes an invalid code a compile error. Colour and rank are derived by helper functions, never stored twice.

### 3.3 Square type

`Square` is a branded number `0..143`; `parseSquare('c3')` and `squareName(square)` are the only conversions. Branding prevents passing a raw index where a square is expected.

## 4. State model

```ts
type Color = 'ivory' | 'ebony';

interface GameState {
  readonly rules: RuleSet;                       // bound at creation
  readonly board: readonly PieceCode[];          // 144
  readonly turn: Color;                          // ivory starts
  readonly quietPlies: number;                   // reset on capture or man move
  readonly ply: number;                          // total plies played
  readonly captured: Readonly<Record<Color, number>>;
  readonly status: GameStatus;                   // cached, recomputed on apply
  readonly history: readonly PositionSnapshot[]; // for undo, oldest first
}

type GameStatus =
  | { readonly kind: 'active' }
  | { readonly kind: 'win'; readonly winner: Color; readonly reason: 'all-captured' | 'no-moves' }
  | { readonly kind: 'draw'; readonly reason: 'king-only' | 'quiet-moves' };

interface PositionSnapshot {
  readonly board: readonly PieceCode[];
  readonly turn: Color;
  readonly quietPlies: number;
  readonly ply: number;
  readonly captured: Readonly<Record<Color, number>>;
  readonly status: GameStatus;
}
```

- Everything is immutable; `applyMove` returns a new state and never mutates the input. Tests assert reference inequality and unchanged input.
- `rules` lives in the state so a serialized game restores with the rule set it was played under; the version is checked on load.
- `status` is cached because every UI read needs it, and recomputing legality after each tap is wasted work. `statusOf(state)` can still recompute for tests.

## 5. Move model

```ts
interface Move {
  readonly from: Square;
  readonly path: readonly Square[];     // landing squares, one per step or jump
  readonly captures: readonly Square[]; // captured squares in order, [] for quiet moves
  readonly promotes: boolean;
}
```

- A quiet move has `path.length === 1` and no captures.
- A capture chain has one captured square per landing square; `path.length === captures.length`.
- Each distinct landing square of a flying King produces a distinct `Move`, because the landing changes the rest of the chain.
- `moveKey(move)` gives a stable string for equality, caching and tests.
- `promotes` is true only when the move ends on the opponent's back row and the mover was a man.

## 6. Move generation

### 6.1 Pipeline

```
generatePseudoMoves(state, from?)
  -> if captures exist: capture sequences only
  -> if rules.captures.longestChainRequired: keep only maximum length
  -> sort deterministically (from, path, captures)
  -> legalMoves(state)
```

Capture-first is how compulsory capture is enforced without a second pass over quiet moves.

### 6.2 Men

- Quiet: two forward diagonals (direction from colour and R19; read `menMoveBackwards`), target playable and empty.
- Capture: all four diagonals when `menCaptureBackwards`, forward only otherwise. The jumped square holds an enemy piece and the landing square is empty and playable.
- Chain: from the new square, repeat with the same piece. A captured square is treated as **blocked** for the rest of the sequence because R9 removes pieces only at the end; it can never be landed on or jumped again.
- Terminal: if `promotesDuringChain` is false, a man that reaches the back row mid-chain keeps jumping as a man. At the end of the chain, set `promotes` only if `requiresTurnEndOnLastRow` and the final square is on the back row.

### 6.3 Flying Kings

- Quiet: for each of 4 diagonals, slide while squares are playable and empty; every square is a legal destination.
- Capture: slide until the first non-empty square. If it is an enemy piece, every empty square beyond it (up to the next blocker) is a landing option when `landsAnywhereBeyondCapture`; otherwise only the immediate square.
- Continue from each landing when `mayChangeDirectionBetweenJumps`; otherwise keep the same diagonal and stop the chain when it cannot continue.
- A square holding a piece captured earlier in the same sequence blocks the ray, matching R9.
- No piece may be captured twice: the DFS tracks captured squares.

### 6.4 Complexity guard

The worst case for flying kings is a sparse board with long diagonals. Branching is bounded by 4 directions and at most 11 landings each. The engine limits no search depth because chains cannot exceed 30 captures and every jump removes a piece from future jumps. A 10 ms budget per move generation on a mid-range phone is the target to verify in M4, not a blocker for M3.

## 7. Validation and apply

- `isLegalMove(state, move)` checks the move appears in `legalMoves(state)`. O(n) comparison via `moveKey` set.
- `applyMove(state, move)`:
  1. Reject if status is not active (`GAME_OVER`).
  2. Reject if `from` is empty or not the mover's (`NO_PIECE`, `NOT_YOUR_PIECE`).
  3. Reject if the move is not in the legal set (`ILLEGAL_MOVE`).
  4. Copy the board, clear `from`, remove captured pieces, place the piece at the final square, promote if required.
  5. Update `quietPlies`: reset on capture or man move, else +1.
  6. Switch turn, increment `ply`, push the previous snapshot.
  7. Compute status in order: opponent has no pieces -> win; opponent has no legal move -> win; only kings left -> draw; quiet limit reached -> draw; else active.
- Errors are a typed `EngineError` with a `code`, never silent failure. The UI can call `isLegalMove` first and avoid exceptions for user input.

## 8. Endings

| Condition | Result |
|---|---|
| Opponent has zero pieces after the move | Win, `all-captured` |
| Opponent has pieces but no legal move | Win, `no-moves` (blockade) |
| Neither side has a man (only kings remain) | Draw, `king-only` |
| `quietPlies >= 2 * rules.endings.drawAfterQuietMovesPerSide` | Draw, `quiet-moves` |
| Otherwise | Active |

`quietPlies` increments every ply and resets to 0 after a capture or a move by a man, exactly as R16 states. King moves do not reset it.

**Confirmed 2026-12-08:** R17 is read literally, so any position where neither player has a man is an immediate draw, including two kings against one. Elimination and blockade wins are evaluated first and take precedence, as implemented in the order above.

## 9. Undo and restoration

- Each `applyMove` pushes the previous position snapshot onto `history`, sharing the immutable board array.
- `undo(state)` returns the last snapshot with the current history minus its last entry; it is O(1) and restores board, turn, counters, captured counts and status exactly.
- Snapshots cost roughly one 144-element array per ply. A 300-ply game is under 1 MB, acceptable for a phone.
- `serialize(state)` writes versioned JSON `{ format: 'sl-checkers-state', version: 1, rulesVersion, ... }`; `deserialize` validates array length, piece codes, turn, counter ranges and rule version, and throws `EngineError` on corruption.
- Undo is unlimited per R21. The store in M4 will expose it; the engine merely provides the primitive.

## 10. Module structure

```
src/core/
  types.ts        Color, PieceCode, Square, Move, GameStatus, GameState, PositionSnapshot
  board.ts        createEmptyBoard, initial position, parity, indexing, name/parse, piece helpers
  movegen.ts      pseudo moves, capture DFS, compulsory filtering, legalMoves, legalMovesFrom
  validation.ts   isLegalMove, moveKey, assertLegal
  apply.ts        applyMove, undo, statusOf, createInitialState
  notation.ts     squareName, formatMove, parseFixture (test helper used by tests only)
  serialize.ts    serialize, deserialize, rules version guard
  errors.ts       EngineError, EngineErrorCode
  index.ts        public surface; no internal module should be imported by UI directly
  rules.ts        unchanged approved rule set
  __tests__/      unit, scenario and perft tests
```

No file in `src/core` may import React, React Native, Expo, `app`, `src/ui` or `src/state`. The existing ESLint rule and isolation test stay in force. `index.ts` is the only import path for M4.

## 11. Engine interface

```ts
export interface CheckersEngine {
  readonly rules: RuleSet;
  createInitialState(): GameState;
  legalMoves(state: GameState): readonly Move[];
  legalMovesFrom(state: GameState, from: Square): readonly Move[];
  isLegalMove(state: GameState, move: Move): boolean;
  applyMove(state: GameState, move: Move): GameState;
  undo(state: GameState): GameState;
  statusOf(state: GameState): GameStatus;
  moveKey(move: Move): string;
  serialize(state: GameState): string;
  deserialize(json: string): GameState;
}

export function createEngine(rules?: RuleSet): CheckersEngine;
```

`createEngine()` binds `DEFAULT_RULES`. M4 will hold one engine instance in the store, call `legalMovesFrom` for tap hints, `applyMove` for a tap, and `undo` for the back button. No rule value crosses into UI code.

## 12. Testing strategy

### 12.1 Fixtures

ASCII board, 12 lines of 12 characters, readable in review:

```
. o . o . o . o . o . o
o . o . o . o . o . o .
...
```

`o` ivory man, `O` ivory king, `x` ebony man, `X` ebony king, `.` empty, `~` off-board or unused cell. A fixture parser asserts 72 playable squares. A second helper builds a state with turn and quiet counter, so each test states only what matters.

### 12.2 Coverage matrix

| Area | Cases |
|---|---|
| Board | 144 cells, 72 playable, parity, main diagonal, name/parse round trip, four corners |
| Initial state | 30 each, rows 5–6 empty, ivory to move, status active |
| Men quiet | Both directions by colour, blocked square, off-board edge, backward step rejected |
| Men capture | Forward, backward, both directions, no landing square, own piece not capturable |
| Compulsory | Quiet move suppressed when any capture exists, including a distant one |
| Chains | Two and three jumps, stop forbidden, branching choice, captured square blocked, no double jump |
| Kings | Quiet slide, blocked ray, capture at distance, multiple landing choices, turn between jumps, no jump over own piece |
| Promotion | End on back row only, mid-chain no promotion, continues as man, promotes after chain ends on row |
| Endings | Last piece captured, blockade, king-only draw, quiet draw at exactly 50 plies, reset on capture and on man move, king move does not reset |
| Apply | Turn switch, captured counts, history length, input immutability, typed errors for wrong turn, empty square and illegal move |
| Undo | Restores each field, multiple undos, undo at start is a no-op or typed error, redo not in v1 |
| Serialization | Round trip, version mismatch, corrupt length, corrupt code |

### 12.3 Test types

- **Unit**: one rule branch per test, table-driven where the inputs differ only by direction.
- **Scenario**: promotion trap, forced capture with no alternative, choice between a short and a long chain (must accept both), blockade constructed from a fixture.
- **Perft-style**: move counts from hand-verified positions with one or two pieces, plus the initial position. Expected numbers are established by hand counting during M3.1 and frozen in the test. No count is invented in this plan.
- **Property checks** (no dependency): applying any generated legal move always yields a valid state (144 cells, one king per side at most, non-negative counters), and undo returns byte-identical serialization.

Coverage target: at least 90 % of branches in `src/core`, measured with `jest --coverage` (already available, no new package).

### 12.4 M3.2 delivery note

`src/core/movegen.ts` exports `generateMoves`, `legalMoves`, `legalMovesFrom` and `hasCaptureAvailable`. It reads every rule value from the state's `RuleSet`, generates only for the side to move, and returns frozen, deterministically sorted moves.

Compulsory capture is evaluated for the whole side before any square is generated, so `legalMovesFrom` cannot leak a quiet move while another piece can capture. M3.2 initially withheld a jump that a chain would have to continue, since R8 forbids stopping early. That boundary was removed in M3.3, where the full chain is generated as one move.

### 12.5 M3.3 delivery note

The man capture search is now a depth-first search over jumps. Captured pieces stay in the board array for the whole sequence and are mirrored in a `captured` set, so they block both landing and any second jump; the square the man vacated is treated as empty so it can be used as a landing later. Every leaf of the search is a complete chain, carried in one `Move` with one landing and one captured square per jump. `promotes` is evaluated only on the final square, and the search continues through the far row when a backward capture exists. The same piece and colour rules are used as in M3.2.

### 12.6 M3.6 delivery note

`src/core/serialize.ts` writes `{ format: 'sl-checkers-state', version: 1, rulesVersion, board, turn, quietPlies, ply, captured, status, history }` as deterministic JSON and restores it as a deeply frozen `GameState`, including every undo snapshot. `deserialize` validates the envelope, every cell, colours, counters, captured counts, status shape, history ordering and the recomputed status; corruption raises `EngineError` with `INVALID_SERIALIZED_STATE`, `UNSUPPORTED_SERIALIZED_VERSION` or `INVALID_RULES_VERSION`. `src/core/validation.ts` adds `moveKey` (`from:path:captures:promotes`) and `isLegalMove`. `src/core/engine.ts` adds the `createEngine` facade, and `src/core/index.ts` is now the single public import path. No serialization dependency was added. Files are as sketched in section 10; `validation.ts` holds only the two move helpers, since `applyMove` keeps its own validated comparison.

### 12.7 M3.7 delivery note

M3.7 adds only test and documentation files: combined-rule scenarios, a deterministic perft utility with hand-verified depth 1 and 2 references, alternate-rule branch tests, seeded simulations with invariant checks, desktop performance observations and a coverage run. Core branch coverage is 97.14% against the 90% target. The complete assessment is in `docs/M3_ENGINE_ACCEPTANCE_REPORT.md`. No production engine file, rule value, schema or public API changed.

## 13. Milestones

| ID | Deliverable | Acceptance |
|---|---|---|
| M3.1 | Types, board, parity, notation, fixture parser, initial state | 72 squares, 30 pieces each, name round trip, immutability tests |
| M3.2 | Man quiet moves and single captures, compulsory filter | Direction and edge tests pass |
| M3.3 | Capture chains, captured-square blocking, promotion timing | Two/three-jump fixtures, no mid-chain king |
| M3.4 | Flying kings, multi-landing captures, direction changes | Ray tests incl. blocked and captured squares |
| M3.5 | Apply, undo, status, typed errors | Full state restoration and ending tests |
| M3.6 | Serialization and public `index.ts` API | Round trip and corrupt input tests |
| M3.7 | Scenario and perft suites, coverage run, review | 90 % branch coverage, all fixtures green, no RN import |

Each milestone is one commit on `develop`; M3 merges to `main` only after the full local validation sequence passes and you accept the engine review.

## 14. Risks and dependencies

| Risk | Impact | Mitigation |
|---|---|---|
| King-only draw scope ambiguous (2v1) | Rule mismatch | Confirmed before M3.5; test pins the chosen reading |
| Captured pieces blocking mid-chain | Rare positions behave differently from some apps | R9 read literally; documented and tested |
| Flying-king branching explosion | Slow move generation on sparse boards | Measure perft timing in M3.4; cap only if measured |
| Multiple identical-looking moves | UI ambiguity | `path` makes moves unique; `moveKey` for equality |
| Undo memory grows with game length | Phone memory | Snapshot cost measured; delta undo deferred |
| Rule values leaking into logic | Wrong behaviour after a rule change | Single `RuleSet` in state, branch tests per flag |
| Serialization format drift | Cannot restore old games | Version field, explicit rejection on mismatch |
| No remote CI | Regressions reach `main` unnoticed | Mandatory local sequence, review checklist |

Dependencies: none new. Jest, TypeScript and `jest-expo` already cover engine and UI projects. Coverage uses Jest's built-in provider.

## 15. Out of scope

Board rendering, touch handling, store, persistence, sound, animation, AI, online play, clocks and iOS build. M3 produces no UI change.

## 16. Approval checklist

- [x] Board geometry and 12×12 indexing accepted
- [x] Move model with `path` and `captures` accepted
- [x] King-only draw reading confirmed
- [x] Undo by snapshots accepted
- [x] Engine interface accepted
- [x] Milestone split accepted

On approval, implementation starts at M3.1 and proceeds in order, with local validation after each milestone.
