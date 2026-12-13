# M3 Engine Acceptance Report

Status: **M3.7 implemented and awaiting final user approval. Not formally approved.**
Date: 2026-12-13
Rules baseline: `docs/GAME_RULES.md` v1.0.0
Engine baseline before M3.7: commit `f3a4753` on `develop`
Scope: quality assurance only. No production engine behaviour, rule value, schema or public API changed.

## 1. Executive summary

M3.7 adds comprehensive scenario, perft, deterministic-simulation, performance and coverage checks for the pure TypeScript core engine. The engine passed every functional check, all 247 repository tests pass, and core branch coverage is **97.14%**, above the approved 90% target.

Verified facts:

- 16 test suites and 247 tests pass, including 65 new core tests.
- Core coverage: 98.48% statements, 97.14% branches, 100% functions, 98.48% lines.
- Perft depth 1 and depth 2 on the initial position are independently hand-verified at 11 and 121.
- Four seeded simulations covered 569 legal turns and 573 positions with all invariants holding.
- Typecheck, lint and Android export pass.
- Expo Doctor remains 19/20 for the known upstream SDK patch drift only.

Recommendation: accept M3.7 and authorise the next milestone (M4 UI) separately. Mobile performance has not been claimed or measured on a phone.

## 2. Approved rules compliance assessment

No rule value or rule implementation changed in M3.7. The existing engine was exercised against the approved rules.

| Rule area | Requirement | Assessment |
|---|---|---|
| R1, R2 | 12x12 board, 72 playable squares, 30 men each, two empty middle rows | Pass, pinned by scenario and board tests |
| R3 | Algebraic square names | Pass, geometry round trip tests |
| R4, R5 | Men step forward only, capture forwards and backwards | Pass, including rule-variant branch tests |
| R6, R7 | Capture compulsory, any complete chain allowed | Pass, including shorter-chain choice and premature-stop rejection |
| R8, R9 | Chain completed in one turn, captured pieces removed at end, no double capture | Pass, including four-jump return-to-origin and blocking tests |
| R10 | Promotion only when the completed turn ends on the last row | Pass for quiet moves, chains, mid-chain crossing and leaving the row |
| R11-R14 | Flying kings, distant captures, free direction changes | Pass, including multiple landings and captured-piece blocking |
| R15 | Loss by elimination or blockade | Pass, with precedence tests |
| R16 | 50-ply quiet-move draw and counter resets | Pass, including king moves not resetting the counter |
| R17 | Immediate king-only draw, including unequal counts | Pass |
| R18 | No threefold repetition or clock | Confirmed unchanged and intentionally absent |
| R19-R21 | Ivory first, algebraic interaction, unlimited undo | Pass |

## 3. Engine architecture assessment

| Check | Finding |
|---|---|
| Single authoritative gameplay source | `src/core` remains the only place that generates moves, applies them and decides status |
| Separation from UI | No React, React Native, Expo, `app`, `src/ui` or `src/state` import exists in `src/core`; the isolation test passes |
| Immutability | States, boards, histories, snapshots and generated moves are frozen; simulations verify previous states never change |
| Determinism | Move generation is sorted; perft and seeded simulations repeat exactly |
| Error handling | Typed `EngineError` codes cover invalid state, illegal move, game over and corrupt saves |
| Serialization integrity | Full undo history round-trips; historical statuses, consecutive plies and safe counters are validated |
| Type safety | Strict TypeScript passes with `noUncheckedIndexedAccess` and exact optional properties |
| Duplication | No rule logic was copied into tests or docs; tests call the public engine |
| State corruption risk | Defensive branches remain for impossible internal states; no reachable corruption path found |
| UI readiness | The public API is sufficient for board interaction, status display, undo and save/load |

No production defect was found, so no production engine change was made.

## 4. Comprehensive scenario-testing results

`src/core/__tests__/scenarios.test.ts` adds 33 combined-rule tests.

| Area | Result |
|---|---|
| A. Initial gameplay | 12x12, 72 playable, 30 each, ivory first, 11 opening moves, alternating turns, material consistency |
| B. Compulsory capture | Single and multiple capturers, quiet suppression, men and kings, shorter chain accepted, premature stop rejected |
| C. Complex captures | Forward and backward jumps, direction changes, branching, return to origin, captured-piece blocking, flying landings, removal timing |
| D. Promotion | Quiet and capture promotion, mid-chain crossing, leaving the last row, newly promoted king flying next turn |
| E. Game termination | Elimination, blockade, king-only draw, 50-ply draw, counter resets, victory precedence, post-game rejection |
| F. Undo and restoration | Quiet, capture, chain, promotion, win, king-only draw, 50-ply draw, multiple undo, exact snapshots |
| G. Persistence | Mid-game history, kings, captured counts, draw counters, game over, corruption rejection, identical continuation |

## 5. Perft methodology and reference results

Counting convention: one node is one complete legal turn. A multi-capture chain is one `Move` and therefore one node at depth 1. Every move is applied through `applyMove`. Depth 0 is 1. A finished position returns 0 at positive depth. The utility is test-only and never mutates its input.

Independently verified references:

| Position | Depth 1 | Depth 2 | Verification |
|---|---:|---:|---|
| Initial position | 11 | 121 | Hand count: 11 opening steps; each leaves row 5 empty, so 11 ebony replies each |
| Compulsory single-chain | 1 | 0 | One complete chain; capture eliminates the opponent |
| Branching man capture | 2 | 12 | Two branches; each leaves three ebony men with two steps each |
| Flying-king capture | 2 | 4 | Two landings; remaining ebony man has two steps in each child |
| Mixed man and king | 3 | Not referenced | King has two landings, man has one capture |
| Terminal position | 0 | 0 | No legal continuation |

Exploratory engine results, clearly not independent references:

| Position | Depth 3 | Depth 4 |
|---|---:|---:|
| Initial position | 1,222 | 10,053 |

Depth 3 took about 1.25 seconds on the test desktop. Depth 4 is computed only to show determinism and reasonable scaling; it is not used as proof of correctness.

## 6. Deterministic simulation results

Four fixed seeds were used: 1, 7, 42 and 2026. Each game is capped at 160 plies.

| Metric | Actual |
|---|---:|
| Games | 4 |
| Completed turns | 569 |
| Positions examined | 573 |
| Endings | seed 1 win, seed 7 hit the ply cap while active, seed 42 win, seed 2026 win |

Invariants checked on every position:

- 144 cells; only playable squares may hold a piece; only codes 0-4 occur.
- Neither side exceeds 30 pieces; board material plus captured counts stays at 30 per side.
- The turn alternates and ply increases by one after every legal turn.
- A king appears only through a promoted man ending on the promotion row; captures may remove kings.
- Every generated move is accepted by `applyMove` from its originating state.
- Earlier states remain byte-identical after moves and serialization.
- Undo restores the exact previous serialization.
- Serialization round-trips preserve equal states and identical legal moves.
- Finished games reject further moves with `GAME_OVER`.

## 7. Performance benchmark results

Environment: Windows 10 Home Single Language, Intel Core i5-9300H at 2.40 GHz, Node 24.14.0, npm 11.9.0, Jest 30.5.2. These are desktop observations from one run, not phone measurements.

| Operation | Iterations | Total | Per operation |
|---|---:|---:|---:|
| Initial legal move generation | 1,000 | 700.94 ms | 0.7009 ms |
| Mid-game legal move generation | 1,000 | 561.00 ms | 0.5610 ms |
| Complex multi-capture generation | 1,000 | 295.25 ms | 0.2953 ms |
| Flying-king quiet generation | 1,000 | 282.31 ms | 0.2823 ms |
| Move application | 3,000 | 2,568.23 ms | 0.8561 ms |
| Undo | 3,000 | 5.70 ms | 0.0019 ms |
| Status evaluation | 500 | 299.10 ms | 0.5982 ms |
| Serialization, 24-ply game | 200 | 44.97 ms | 0.2248 ms |
| Deserialization, 24-ply game | 200 | 3,469.98 ms | 17.3499 ms |
| Serialization, 100-ply game | 10 | 5.98 ms | 0.5980 ms |
| Deserialization, 100-ply game | 10 | 529.46 ms | 52.9457 ms |
| Status, 100-ply game | 10 | 5.36 ms | 0.5360 ms |
| Perft depth 3, initial | 1 | 1,245.59 ms | 1,245.59 ms |

Observations:

- Move generation and application are comfortably sub-millisecond on this desktop for the positions measured.
- Undo is effectively free because it reads a stored snapshot.
- Deserialization is the slowest routine operation because every historical snapshot is re-validated and re-scored. A 100-ply save takes about 53 ms here. That is acceptable for an explicit load, but it should not run on every render.
- Perft depth 3 is a test utility cost, not a gameplay cost.
- No fragile per-operation millisecond assertion is used; the suite only enforces a broad whole-run ceiling.

## 8. Coverage results

Command: `npm test -- --ci --coverage`. The repository-wide summary includes UI and scaffold files. The core-only figures below come from the same coverage data, restricted to `src/core`.

| Scope | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| Core engine | 98.48% | 97.14% | 100% | 98.48% |
| Repository total | 97.54% | 95.15% | 97.82% | 97.64% |

By core file:

| File | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| `apply.ts` | 94.12% | 92.50% | 100% | 94.12% |
| `board.ts` | 100% | 100% | 100% | 100% |
| `engine.ts` | 100% | 100% | 100% | 100% |
| `errors.ts` | 100% | 100% | 100% | 100% |
| `index.ts` | 100% | 100% | 100% | 100% |
| `movegen.ts` | 97.78% | 94.49% | 100% | 97.78% |
| `rules.ts` | 100% | 100% | 100% | 100% |
| `serialize.ts` | 100% | 100% | 100% | 100% |
| `status.ts` | 100% | 100% | 100% | 100% |
| `types.ts` | 100% | 100% | 100% | 100% |
| `validation.ts` | 100% | 100% | 100% | 100% |

Remaining uncovered branches are defensive paths that cannot be reached through the public API:

- `apply.ts`: empty-path guard after a matched legal move, and a missing final history entry after a non-empty check.
- `movegen.ts`: internal default arguments for the `vacated` square, an impossible null `over` square, sorting branches when one path is a strict prefix of another (legal leaves cannot do this), a non-null kind after a colour match, and a null kind after a colour match.
- The two `promotedPiece` fallback branches require a legal promoting king, which the generator never produces.

No coverage exclusion was added to inflate the result. Test helper files were excluded through the collection pattern because they are not production source.

## 9. Known limitations and outstanding issues

| Item | Impact | Recommendation |
|---|---|---|
| Deserialization cost grows with history | 53 ms for a 100-ply save on this desktop | Load on explicit restore, not during rendering; consider lazy history validation only if phone profiling shows a problem |
| No mobile performance measurement | Desktop numbers do not prove phone speed | Profile legal-move generation and tap response in M4 or M5 on a device |
| Perft depth 4 is exploratory | Not independently verified | Use depth 1 and 2 references as the correctness gate; treat deeper counts as regression benchmarks |
| No threefold repetition or clock | Approved v1 behaviour | Keep out until a future rule-set version |
| Unexpected positions | Fixtures may be artificial | Production integrity is covered by seeded full-game simulation from the standard start |
| Defensive uncovered branches | Small residual coverage gap only | Leave them; they guard impossible states |

No production defect, rule deviation or regression was found.

## 10. Public API readiness

`src/core/index.ts` remains the single import path. It exports:

- `createEngine` and `CheckersEngine`.
- `createInitialState`, `legalMoves`, `legalMovesFrom`, `isLegalMove`, `applyMove`, `undo`, `canUndo`, `statusOf`.
- `serialize`, `deserialize`, `moveKey`.
- Board geometry and piece helpers, rule types, `DEFAULT_RULES`, `RULE_SET_VERSION` and typed errors.

No signature or schema changed in M3.7. The API supports every interaction the future board needs: enumerate legal destinations, apply a tap, show status, undo, save and restore.

## 11. UI integration recommendations

1. Import only from `src/core` or `@core`, never from internal files.
2. Hold one engine instance and one authoritative `GameState` in the M4 store.
3. Call `legalMovesFrom` when a piece is selected, and pass one returned `Move` to `applyMove`.
4. Treat `status.kind` as the source of truth for win, draw and active states.
5. Disable the board and undo safely when the game is over.
6. Serialize only at explicit save points or app background; do not deserialize on every render.
7. Keep all rule text and rule decisions out of the UI layer.
8. Do not reimplement compulsory capture, promotion or ending logic for hints; use the engine output.

## 12. Final acceptance checklist

- [x] M3.6 prerequisite verified at `f3a4753`.
- [x] Three M3.6 deserialization corrections confirmed in source and tests.
- [x] No change to approved rules, board size, schema or public API.
- [x] Scenario suites cover A through G.
- [x] Perft utility implemented with documented convention.
- [x] Initial depth 1 and 2 independently hand-verified.
- [x] Reference positions established for compulsory, branching, flying-king, mixed and terminal cases.
- [x] Deterministic seeded simulations run with invariants.
- [x] Desktop performance measured without fragile thresholds.
- [x] Core branch coverage exceeds 90%.
- [x] Typecheck, lint, tests and Android export pass.
- [x] Expo Doctor drift reported, no dependency changed.
- [x] `main` and `.openbot/` untouched.
- [ ] Final user approval of M3.7.
- [ ] Explicit authorisation of M4.

## 13. Git and validation details

Validation performed on 2026-12-13:

| Command | Result |
|---|---|
| `npm ci` | Pass; 1,277 packages, 22 moderate audit warnings in transitive packages |
| `npm run typecheck` | Pass, 0 errors |
| `npm run lint` | Pass, 0 problems |
| `npm test -- --ci` | 16 suites, 247 tests pass |
| `npm test -- --ci --coverage` | 16 suites, 247 tests pass; repository 97.54% statements, 95.15% branches |
| `npx expo-doctor` | 19/20; only SDK version check failed |
| `npx expo export --platform android` | Pass; 2.4 MB Hermes bundle, 1,126 modules |

Known Expo SDK drift, unchanged in M3.7: `expo` expects ~58.1.3 (found 58.1.1), `expo-router` ~58.1.0 (58.0.34), `expo-status-bar` ~58.0.6 (58.0.5), `@expo/metro-runtime` ~58.0.19 (58.0.18), `react-native-screens` ~4.31.0 (4.30.1), `react-native` 0.88.2 (0.88.1). No dependency was upgraded.

Files added: `src/core/__tests__/scenarios.test.ts`, `perft.ts`, `perft.test.ts`, `rule-variants.test.ts`, `simulation.test.ts`, `performance.test.ts`, and this report.
Files modified: `src/core/__tests__/serialize.test.ts`, `docs/PROGRESS.md`, `docs/M3_IMPLEMENTATION_PLAN.md`.

Commit: the M3.7 commit on `develop` created after this validation. Push is manual from an authenticated terminal with `git push origin develop`. `main` remains at `330ee4d`.
