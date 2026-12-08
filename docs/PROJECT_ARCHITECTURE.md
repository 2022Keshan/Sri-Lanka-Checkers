# Project Architecture

Status: **Proposed — awaiting approval**
Owner: Chief Software Architect
Last updated: milestone M0

## 1. Goals and constraints

| Goal | Consequence |
|---|---|
| Correct Sri Lankan checkers | Rules live in a single explicit, configurable rule set |
| Rules may change after sign-off | Engine reads a `RuleSet` object; no rule values hard-coded in logic |
| Fast, testable logic | Pure TypeScript engine with no React Native dependency |
| Android first, iOS later | Expo managed workflow, EAS Build |
| Small-team delivery | One app, one codebase, no backend in v1 |
| Future AI and online play | Engine exposes a clean state-in / move-out API |

Out of scope for v1: online multiplayer, accounts, cloud saves, monetisation, backend services.

## 2. Layered architecture

```
┌──────────────────────────────────────────────┐
│  app/          Screens & navigation          │  Expo Router
├──────────────────────────────────────────────┤
│  src/state/    Game session store            │  Zustand + selectors
├──────────────────────────────────────────────┤
│  src/ui/       Presentational components     │  React Native
├──────────────────────────────────────────────┤
│  src/core/     Game engine (pure)            │  TypeScript only
└──────────────────────────────────────────────┘
```

Dependency direction is strictly one-way: **app → state → ui → core**, and `core` depends on nothing.

Enforced by:

- ESLint `no-restricted-imports` rules per folder.
- Review checklist.
- A test that imports `src/core` with no React Native module resolution available (engine tests run under plain `jest`, not `jest-expo`).

### 2.1 `src/core` — the engine

Pure functions and immutable data. No timers, no randomness at module level, no storage, no platform APIs.

| Module | Responsibility |
|---|---|
| `types.ts` | `Color`, `PieceKind`, `Square`, `Move`, `GameState`, `RuleSet` |
| `board.ts` | Board creation, indexing, cloning, square arithmetic |
| `rules.ts` | `RuleSet` type + the single `DEFAULT_RULES` object (approved v1.0.0) |
| `movegen.ts` | Pseudo-legal moves, capture paths, mandatory-capture filtering |
| `validation.ts` | Legality checks, apply-move guards |
| `apply.ts` | Applies a move, handles captures and promotion, returns a new state |
| `status.ts` | Win, loss, draw detection |
| `notation.ts` | Human-readable square and move notation for logs and tests |
| `serialize.ts` | Stable JSON encode/decode for save/restore and tests |

**Design rules**

- Every public function is pure and returns new values; no in-place mutation of inputs.
- No `Date.now()`, `Math.random()`, or I/O inside `core`. Time and randomness are injected where needed (e.g. future AI).
- A move is validated in full before it is applied; an invalid move throws a typed error, never silently corrupts state.
- `GameState` carries a move history so undo and repetition-based draws are possible later.

### 2.2 Board model

- 12×12 grid, index `0..143` with `index = row * 12 + col`; row 0 is the top, row 11 the bottom.
- Algebraic names: columns `a`-`l`, ranks `1`-`12` counting up from ivory's back row, so `a1` is the bottom-left and `l12` the top-right.
- Playable squares are the dark squares, where `(row + col) % 2 === 0`: 72 in total. Colour parity is derived, never stored.
- The full mapping, including the parity formula and the name of every corner, is normative in [`BOARD_COORDINATES.md`](BOARD_COORDINATES.md). The UI must use the geometry helpers rather than its own arithmetic.
- Board is a flat `readonly number[]` of length 144 with piece codes (`0` empty, plus codes for light/dark man/king). Flat arrays are cheap to clone at this size and trivially serialisable.

### 2.3 `src/state` — session layer

- `gameStore.ts` — one store for the current game: `GameState`, selection, legal-move cache, last move, undo stack, settings.
- Actions delegate all rule decisions to `core`; the store never inspects board geometry itself.
- Persistence adapter writes the in-progress game as JSON to AsyncStorage. Storage is behind an interface so tests use an in-memory implementation.

### 2.4 `src/ui` — presentation

- `Board.tsx` sizes itself from available width; square size is a computed value, never a hard-coded pixel.
- `Square.tsx`, `Piece.tsx`, `Hud.tsx`, `MoveHint.tsx`.
- Rendering is driven only by props derived from state selectors. No rule logic in components.
- Touch handling: tap-to-select and tap-to-move in v1; drag-and-drop evaluated as a later enhancement.

### 2.5 `app/` — routing

Expo Router screens only: `index` (home), `game` (board), `settings`, `rules` (read-only reference). Screens wire the store to components; they contain no game logic.

## 3. Key data flow

```
user tap → screen handler → store action
        → core.legalMoves()  (cached per position)
        → core.applyMove()   → new GameState
        → store emits → selectors → components re-render
```

The engine is the only place a board changes.

## 4. Rule configurability

`RuleSet` is a single object covering every rule that could vary:

- board and starting layout
- men movement and capture directions
- king movement (short vs. flying) and capture limits
- capture obligation and maximum-capture preference
- multi-capture continuation and promotion timing
- draw conditions

`DEFAULT_RULES` ships with the values approved in `GAME_RULES.md`. Until sign-off it is marked provisional in code comments and blocked by a failing "rules approved" test, so the app cannot be built as released with unconfirmed rules.

## 5. Testing strategy

| Level | Tool | Coverage target |
|---|---|---|
| Engine unit tests | `jest` (node env) | Every rule branch, including captures, promotion, draws |
| Engine scenario tests | `jest` with board fixtures | Full games from known positions |
| Store tests | `jest` | Undo, restart, persistence round-trip |
| Component tests | `@testing-library/react-native` | Board renders, taps select and move |
| Manual device checks | Expo Go / dev build | Layout, touch targets, performance |

Engine tests use notation-based fixtures (ASCII board snippets) so rule reviewers can read them.

## 6. Build and release

- Expo managed workflow; EAS Build produces an Android AAB for Play Store and an APK for internal testing.
- Config in `app.json` / `eas.json`; bundle identifiers fixed in M1.
- Versioning: semantic versioning; `versionCode` increments automatically per build.
- iOS target confirmed in M1 but built only after Android v1.

## 7. Performance notes

A 12×12 board with 60 pieces is still small for move generation. It can be brute force; no bitboards, no WebAssembly, no worker threads in v1. Memoised per-position legal moves are enough. Revisit only if move ordering for AI becomes a bottleneck.

## 8. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Rules unconfirmed or contested | Engine rewritten late | RuleSet abstraction; rules sign-off gate before M3 |
| Variant drift between players | Wrong product | Ship a visible "Rules" screen and a rules version number |
| Expo limitations for a board game | Low | None expected; pure JS rendering is sufficient |
| Scope creep (AI, online) | Delays v1 | Explicit non-goals in the roadmap |
