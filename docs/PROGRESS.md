# Development Progress Report

Updated: 2026-12-08 — local-first validation adopted; GitHub Actions disabled

## Status

| Item | State |
|---|---|
| Overall phase | M3 core engine in progress; M3.1 and M3.2 done |
| Current milestone | M3 — Core engine: **M3.1 and M3.2 complete**, M3.3 awaits approval |
| Next milestone | M3.3 — capture chains and promotion timing |
| Blocking item | None for M3.2; M3.3 needs the user's go-ahead |
| Engine code | Board geometry and initial state (M3.1); man steps, single captures and compulsory filter (M3.2); no chains or kings yet |
| App scaffold | Expo SDK 58, React Native 0.88.1, TypeScript 6 |
| Android device check | **Passed, 2026-12-07** — Expo Go on the user's Android phone |
| Board size | **12×12, 30 pieces** (approved rule set v1.0.0) |
| Git | M3.1 and M3.2 committed on `develop`; `main` unchanged until milestone review |
| Validation | Local only; GitHub Actions disabled 2026-12-08 (ADR-014) |

## M3.2 results — man steps, single captures, compulsory filter

**Scope delivered.** `src/core/movegen.ts` generates man steps and single jumps, applies compulsory capture across the whole side, and exposes `generateMoves`, `legalMoves`, `legalMovesFrom` and `hasCaptureAvailable`. No chains, kings or move application, by milestone design.

| Check | Command | Result |
|---|---|---|
| Clean install | `npm ci` | Pass; deprecated transitive packages only |
| Typecheck | `npm run typecheck` | Pass, 0 errors |
| Lint | `npm run lint` | Pass, 0 problems |
| Tests | `npm test -- --ci` | 6 suites, 63 tests, all pass (31 new) |
| Expo health | `npx expo-doctor` | 20/20 checks pass |
| Android export | `npx expo export --platform android` | Success, 2.4 MB Hermes bundle |

**Tests added.** `src/core/__tests__/man-moves.test.ts` covers forward-only steps for both colours, edges, blocked and occupied squares, captures in both directions for both colours, capturing a king, no friendly captures, missing landing squares, compulsory suppression by the capturer and by other pieces, turn isolation, promotion flags for steps and captures, determinism, frozen results and the agreement between the three public generators. The initial position is pinned at 11 legal ivory steps, hand-counted from the bottom row.

**Known boundary.** A jump that a chain would have to continue is withheld, since R8 forbids stopping early and chains are M3.3. Tested explicitly. No illegal move is offered; a position with only chain captures returns no moves until M3.3.

**Next:** M3.3 (capture chains, captured-square blocking, promotion timing) only after approval.

## M3.1 results — types, board, coordinates, initial state

**Scope delivered.** Types, piece encoding, geometry, square naming, parity, initial board and state, and test fixtures. No move generation.

| Check | Command | Result |
|---|---|---|
| Clean install | `npm ci` | Pass; audit warning about deprecated transitive packages only |
| Typecheck | `npm run typecheck` | Pass, 0 errors |
| Lint | `npm run lint` | Pass, 0 problems |
| Tests | `npm test -- --ci` | 5 suites, 32 tests, all pass |
| Expo health | `npx expo-doctor` | 20/20 checks pass |
| Android export | Not run | No dependency, config, routing or UI change in M3.1 |

**Files added or changed.**

| File | Purpose |
|---|---|
| `docs/BOARD_COORDINATES.md` | Normative index/row/column/name mapping, parity formula, corners, directions |
| `src/core/types.ts` | `Color`, `PieceCode`, branded `Square`, `Move`, statuses, state, snapshot |
| `src/core/errors.ts` | `EngineError` with typed codes |
| `src/core/board.ts` | Geometry, names, parity, initial board and state, piece helpers |
| `src/core/__tests__/fixtures.ts` | ASCII board reader/writer for readable tests |
| `src/core/__tests__/board-geometry.test.ts` | 9 tests: 144 cells, 72 playable, corners, round trips, bad names |
| `src/core/__tests__/initial-state.test.ts` | 10 tests: 30 per side, empty middle rows, freeze, helpers, fixtures |

**Facts pinned by tests:** `a1` is bottom-left and unplayable, `l1` is bottom-right and playable, `a12` top-left playable, `l12` top-right unplayable, `f7` is index 65, every one of the 144 names round-trips.

**Deviation from the plan's module sketch:** `createInitialState` lives in `board.ts` because M3.1 is board and starting-position work; `apply.ts` will hold move application, undo and status in M3.5. No behavior was implemented early.

**Next:** M3.2 (man quiet moves and compulsory captures) only after approval.

## M1 results (actual command output)

| Check | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | Pass, 0 errors |
| Lint | `npm run lint` | Pass, 0 problems |
| Boundary rule | deliberate `react-native` import inside `src/core` | Fails as intended (`no-restricted-imports`) |
| Tests | `npm test -- --ci` | 2 suites, 4 tests, all pass |
| Bundle | `npx expo export --platform android` | Success, 1125 modules, 2.4 MB bundle |
| Config | `npx expo-doctor` | 20/20 checks pass |
| CI-equivalent clean install | `npm ci` then typecheck, lint, test | Pass (workflow commands verified locally) |
| Remote CI | GitHub Actions run on `main` | **Not started** — GitHub account locked for billing; see Risks |
| Device | Expo Go smoke test | **Pass, 2026-12-07** — app opened on the user's Android phone; placeholder home screen confirmed |

## Delivered

- Expo + TypeScript project with Expo Router entry (`app/`).
- Strict TypeScript, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, path aliases.
- ESLint flat config with layer-boundary rules; Prettier.
- Jest with two projects: `core` (Node, no React Native resolvable) and `ui` (`jest-expo` + RNTL).
- Placeholder home screen, no board, no rules, no movement.
- CI workflow for typecheck, lint and test.
- ADR-011 recording resolved toolchain versions.

## Deviations from the M1 plan

| Plan | Actual | Reason |
|---|---|---|
| No `react-dom` | `react-dom` 19.3.0 installed | Expo Router's web-only Radix peers require it; without it npm cannot resolve |
| `react-test-renderer` | `test-renderer` 1.3.2 | RNTL 14 requires the new package; React Test Renderer is deprecated |
| `zustand` in M1 | Not installed | Per user adjustment; arrives in M4 |
| Branded splash | Removed from `app.json` | SDK 58 moved splash config to the `expo-splash-screen` plugin; deferred to M5 |
| Path aliases untested | Verified | Android bundle resolves `@ui` and `@theme` |

## Risks

| Risk | Status |
|---|---|
| Rules unresolved | **Closed** - approved as `GAME_RULES.md` v1.0.0 on 2026-12-07 |
| No emulator on this machine | Open - device checks run through Expo Go on the user's phone; emulator recommended before M4 |
| GitHub Actions blocked | **Closed** - the workflow is deliberately disabled (ADR-014); validation is local in `docs/LOCAL_VALIDATION.md`. Cost stays zero. |
| Local checks are the only gate | Accepted risk - no remote second opinion; mitigated by recording each milestone's real results and requiring a device check for UI work |
| Android package id `lk.slcheckers.app` | Provisional until the first build |

## Next actions

1. Review and approve M3.2, then authorise M3.3 (capture chains and promotion timing).
2. Keep the in-app rules screen text aligned with `GAME_RULES.md` v1.0.0 when it is built in M4.
3. Run the local validation sequence at the end of every milestone.

## Local validation — 2026-12-08 (after the CI change)

| Check | Command | Result |
|---|---|---|
| Clean install | `npm ci` | Pass; dependency warnings only (deprecated transitive packages) |
| Typecheck | `npm run typecheck` | Pass, 0 errors |
| Lint | `npm run lint` | Pass, 0 problems |
| Tests | `npm test -- --ci` | 3 suites, 14 tests, all pass |
| Expo health | `npx expo-doctor` | 20/20 checks pass |
| Android export | `npx expo export --platform android` | Success, 2.4 MB Hermes bundle, `dist/` |
| Remote CI | GitHub Actions workflow | Disabled (`disabled_manually`); no run on push |

## M2 results

| Check | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | Pass, 0 errors |
| Lint | `npm run lint` | Pass, 0 problems |
| Tests | `npm test -- --ci` | 3 suites, 14 tests, all pass |
| Config | `npx expo config --type public` | `extra.rulesVersion` 1.0.0, `extra.boardSize` 12 |
| Expo health | `npx expo-doctor` | 20/20 checks pass |
| Remote CI | GitHub Actions | Disabled by decision (ADR-014); validation is local |
| Device | Expo Go | Passed in M1, placeholder screen; not re-run for this text-only change |

### Deliverables

| Item | State |
|---|---|
| `GAME_RULES.md` v1.0.0 | Approved; 21 rules; 16 decisions logged; variant distinction documented |
| `DEFAULT_RULES` | `src/core/rules.ts`, frozen, typed, version 1.0.0; 10 tests assert it |
| ADR-012 / ADR-013 | 12×12 board; approved rule set and variant identity |
| `app.json` | `extra.rulesVersion` and `extra.boardSize` for release gating |
| Consistency review | 7 cross-rule interactions resolved explicitly in `GAME_RULES.md` section 3 |

### Acceptance criteria

- [x] All 16 questions answered
- [x] Every rule cites the user and a date
- [x] `GAME_RULES.md` status APPROVED, version 1.0.0
- [x] `DEFAULT_RULES` matches the approved rules, guarded by tests
- [x] No 10×10 reference in current documents (historical M0/M1 plans kept as records)
- [x] Typecheck, lint and tests pass
- [x] M2 completion report written
- [x] Remote CI is not an acceptance item (workflow disabled, local validation adopted)

## M2 timeline

| Date | Event |
|---|---|
| 2026-12-07 | Device verification accepted; board size changed to 12×12 with 30 pieces |
| 2026-12-07 | `GAME_RULES.md` rewritten: confirmed rules, 16 open decisions, sources |
| 2026-12-07 | `M2_IMPLEMENTATION_PLAN.md` created; questionnaire issued |
| 2026-12-07 | All 16 answers approved; rules v1.0.0 frozen; M2 closed |
