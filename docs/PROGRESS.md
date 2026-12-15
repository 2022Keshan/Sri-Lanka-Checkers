# Development Progress Report

Updated 2026-12-15. M9 provisionally accepted. M10 Android preparation completed locally.

## Status

| Item | State |
|---|---|
| Overall phase | Offline Local Multiplayer and Player vs Computer |
| Current milestone | [M10 release preparation](M10_RELEASE_READINESS_REPORT.md) |
| Next milestone | No subsequent milestone started |
| Blocking item | User's physical-device acceptance of the complete match flow |
| Engine code | Frozen since M3.7; M5 changes no engine API, behaviour or serialization |
| App scaffold | Expo SDK 58, React Native 0.88.1, TypeScript 6 |
| Android device check | Standalone preview installation and acceptance pending |
| Board size | **12×12, 30 pieces** (approved rule set v1.0.0) |
| Git | M8 published at `11b6cc1`. M9 and M10 local only. |
| Validation | Local only; GitHub Actions disabled 2026-12-08 (ADR-014) |

## M10 results

The M9 baseline passed 641 tests. The offline release profiles, permissions, production labels and result recovery were prepared. All 646 tests passed in both runs with 93.61% repository branch coverage. Expo Doctor remains at 19/20. Android export passed. There is no APK, AAB, signed-device acceptance or publication. [Release issues](RELEASE_BLOCKERS.md) and [owner decisions](M10_RELEASE_READINESS_REPORT.md) remain open.

## M9 results

Added 200-result local history, filters, details, confirmed deletion, active duration, statistics by mode and level, and read-only replay. The 602-test M8 baseline grew by 39 tests. Both two-worker and serial coverage runs passed all 641 tests across 48 suites. Branch coverage reached 93.60% overall, 97.14% in core, 97.33% for history, 100% for statistics and 95.65% for replay logic. A separate 200-game simulation matched all 32,328 turns. See the acceptance report for validation, storage measurements, limitations and the Expo Go checklist.

## M7-R1 results

Added Ivory, Ebony and Random, protected computer openings, saved sides, staged multi-jumps and weighted Easy play. Retained cooperative search and production budgets. The seeded benchmark finished 28 games under engine rules and capped four, with no illegal moves or runtime failures.

All 583 tests in 45 suites passed. Computer-turn branch coverage reached 93.75%. Core branch coverage remained 97.14%. See the [report](M7_R1_AI_ACCEPTANCE_REPORT.md) for validation and physical checks.

## Original M7 results before R1

Easy chooses a random legal turn. Medium, Hard and Expert apply progressively larger search budgets to complete engine moves. The human plays Ivory and paired Undo restores the last human choice. Pending replies pause during confirmations, screen changes and backgrounding. Computer saves retain their level. Existing Local Multiplayer saves remain supported.

All 562 tests passed in 43 suites. Repository branch coverage reached 92.04%. The engine remains unchanged. Clean install, typecheck, lint and Android export passed. Expo Doctor still flags six pre-existing version differences.

## M6 results

One versioned local match preserves the engine position and full undo history. Settings persist sound and future player names separately. Local setup and replacement confirmation are available. Computer and online modes are disabled.

All 529 tests in 41 suites passed. Repository statement coverage reached 96.50%. Persistence and settings logic reached 100% branch coverage. Clean install, typecheck, lint and Android export passed. Expo Doctor reported only the existing six-package drift. The acceptance report contains the full device procedure.

## M5 results - fully playable offline two-player game

**Accepted with M5-R1 on 2026-12-15.** M5
consolidates the remaining essential M4.4–M4.7 scope, as directed on 2026-12-14.

### What was built

| Area | Delivery |
|---|---|
| Controller | `src/state/gameSession.ts` — pure immutable session over the engine, plus `useGameSession` |
| Selection | Tapping a side's piece selects it; legal destinations come only from `legalMovesFrom` |
| Movement | Ordinary man steps, backward captures, flying-king captures and promotion through `applyMove` |
| Compulsory capture | Only capturing pieces are selectable when a capture exists |
| Chains | Progressive landings with pending removals; one engine move committed at the end |
| Panels | Live pieces, captured counts and turn/waiting badges from engine state |
| Highlighting | Fixed priority: previous move, compulsory/selectable, selected, destinations, chain, pending removal |
| Undo | Delegates to `canUndo`/`undo`; blocked mid-chain |
| Restart / Menu | Confirmation dialogs; no accidental loss of a live match |
| Endings | Winner or draw with reason, Play Again and Main Menu |
| Rules | `RulesScreen` mirroring `GAME_RULES.md` v1.0.0, with `app/rules.tsx` |
| Cleanup | Piece showcase, prototype tag, R2 label and technical footer removed from the gameplay screen |
| Offline | No network calls, accounts, analytics, persistence or new dependency |

### Test growth

| Run | Suites | Tests |
|---|---:|---:|
| M4.3 baseline | 34 | 399 |
| M5 | 38 | 472 |

The increase is 4 suites and 73 tests: the gameplay controller, the tap-level
flow, the view model and the rules screen, plus rewritten screen tests for the
new props and result banner.

### Validation (actual, 2026-12-14)

| Check | Result |
|---|---|
| `npm ci` | Pass; 1,277 packages; 22 moderate npm advisories (pre-existing, not a gate) |
| `npm run typecheck` | Pass, 0 errors |
| `npm run lint` | Pass, 0 problems |
| `npm test -- --ci` | 38 suites, 472 tests pass |
| `npm test -- --ci --coverage` | Pass; repository 95.62% statements, 90.37% branches, 96.84% functions, 95.67% lines (`src/state` 84.56/70.53/89.47/83.78, `src/ui` 98.5/93.87/100/98.5) |
| `npx expo-doctor` | 19/20; the only failure is the known six-package Expo SDK drift |
| `npx expo export --platform android` | Pass; 1,156 modules, 2.5 MB Hermes bundle |

### Boundaries respected

- `src/core` is untouched; all legality, endings and undo remain engine-owned.
- `src/ui` never calls move generation or apply; it consumes the session and the
  view model.
- No dependency was added or upgraded; no web export; branch stayed `develop`.

### Remaining limitations

- Board cells stay 23–46 dp on common phones, below the 44 dp guideline.
- The match is memory-only; closing the app loses it. Persistence is M6.
- No sound, animation, haptics or theme selection yet.
- `PieceShowcase` remains as an unmounted internal reference.

The full acceptance checklist is in
`docs/M5_OFFLINE_GAMEPLAY_ACCEPTANCE_REPORT.md`.

## M4.1-R2 acceptance - wooden visual identity frozen

**Result.** The wooden redesign was reviewed by the user on a physical Android
phone and approved on 2026-12-14 as the working visual identity. The following
elements passed that review:

| Element | Status |
|---|---|
| Traditional wooden board | Passed |
| Wooden frame and gold inlay | Passed |
| Ivory and Ebony pieces | Passed |
| Original application emblem | Passed |
| Deep green background | Passed |
| Wooden gameplay controls | Passed |
| Player information panels | Passed |
| Text readability | Passed |
| Board orientation | Passed |
| 12 × 12 starting arrangement | Passed |

The palette, textures, frame, pieces and emblem are now frozen. R2 technical
validation was completed in the same run as M4.3 and is recorded below.

**Deferred to the M4.6 visual-refinement backlog** (not implemented now): more
realistic natural wood grain; three-dimensional piece appearance; stronger Ebony
contrast on dark squares; clearer Ivory king crown; removal of horizontal
background bands; subtle directional lighting and shadows; maximum practical
board size; removal of the development-only piece showcase; removal of prototype
messaging from the final app.

## M4.2 closure — responsive production board

**Status: complete and closed 2026-12-14.** The milestone was re-audited against
the board requirements rather than the test count.

| Requirement | Evidence |
|---|---|
| Reusable production board | `GameBoard` is the only board renderer used by the gameplay screen |
| Arbitrary engine positions | Empty, starting, middlegame, endgame, terminal and sparse boards all render |
| Men and kings | All four engine codes render; king crowns asserted |
| Coordinate mapping | `a12`/`l12`/`a1`/`l1`/`f7` asserted through labels and tap indices |
| Responsive sizing | Cell size derived from the measured slot; 17–46 dp cells asserted |
| Square-press callbacks | Playable squares report their engine index; light squares do not |
| Non-playable protection | No handler is attached to light squares |
| Disabled and read-only | Both modes paint normally and suppress taps |
| External visual states | Eleven `SquareHighlight` values are painted, never derived |
| Accessible descriptions | Coordinate, shade, occupant, state and mode are announced |
| No engine mutation | Rendered positions stay byte-identical after render and taps |
| Wooden theme preserved | R2 tokens and textures unchanged by M4.3 |
| Automated tests | 34 suites, 399 tests, all passing |

## M4.3 results — production piece components

**Objective.** Verify and refine the four production pieces without redesigning
the approved wooden look.

**Findings.** The R2 pieces already rendered all four types from engine codes,
were memoised and sat inside squares that described them for assistive
technology. Two real gaps remained: the piece geometry was untested inline
arithmetic, and on the smallest cells the three crown points could overhang the
crown bar.

**Changes.**

| Area | Change |
|---|---|
| `src/ui/pieceLayout.ts` | New pure geometry helper: every rim, ring, core, crown and highlight measurement from one diameter, with minimum sizes and whole-pixel rounding |
| `Piece.tsx` | Consumes the helper; crown points are narrowed to fit the bar at every size; no colour, shape or layout change on real cells |
| `BoardSquare.tsx` | Piece diameter comes from `pieceDiameterForCell`, the shared cell-to-piece contract, instead of inline token arithmetic |
| Tests | New piece geometry suite, expanded piece suite, new board-level piece suite: 37 net new tests |

**Preserved.** All four piece types, approved colours, man/king distinction,
board interaction, read-only prototype behaviour, theme tokens and the engine
boundary. No image assets or rendering library was added.

**Limitations.** Cell sizes remain 23–46 dp on common phones; the board cannot
reach the 44 dp touch-target guideline without a different presentation, which
stays out of scope. M4.3 has not been checked on a physical device.

**Validation (actual, 2026-12-14 — covers R2 and M4.3).**

| Check | Command | Result |
|---|---|---|
| Clean install | `npm ci` | Pass; 1,277 packages |
| Typecheck | `npm run typecheck` | Pass, 0 errors |
| Lint | `npm run lint` | Pass, 0 problems |
| Tests | `npm test -- --ci` | 34 suites, **399 tests**, all pass |
| Coverage | `npm test -- --ci --coverage` | Repository 98.04% statements, 95% branches, 98.42% functions, 98.13% lines; `src/ui` and `src/theme` 100% |
| Expo health | `npx expo-doctor` | 19/20, known six-package SDK version drift only |
| Android export | `npx expo export --platform android` | Pass, 2.5 MB Hermes bundle, 1,150 modules |

Test count moved from 362 to 399 (+37): 12 new pure geometry tests, 19 net new
piece tests (four existing piece tests replaced by 23) and 6 new board-level
piece tests. No regression test was removed.

**Next:** review and Expo Go check of M4.3. M4.4 stays closed.


## M4.2 results — responsive production board

**Objective.** Turn the prototype grid into a reusable board that can display any
engine position and report square taps, without becoming a game controller.

**Production board contract.** `GameBoard` accepts the engine board and
geometry, a computed cell size, optional per-square highlights, an optional
`onSquarePress(square)` callback, and `disabled` or `readOnly` flags. Squares
carry `SquareHighlight` values (`selected`, `selectable`, `legal-destination`,
`capture-destination`, `compulsory-capture`, `capture-chain`,
`pending-removal`, `previous-origin`, `previous-destination`, legacy
`last-move`). The board paints these; it never decides them.

**Presentation only.** The board reads `board[index]`, `geometry.isPlayable`,
`colorOf`, `isKing` and `geometry.name`. It does not import move generation,
legality, status, apply, undo or serialization. Taps only report an index.

**Sizing.** `computeBoardMetrics` subtracts the frame inset from the measured
slot, caps the board at 560 dp, and floors to a whole cell size. The grid side
is always `cellSize × 12`, so rows and columns cannot drift from the frame.
Static squares render as plain views; only playable squares on an interactive
board become `Pressable`s.

**Positions.** Tests cover the engine start position, an empty board, mixed men
and kings, a middlegame, an endgame and a terminal board. No production
component contains a hard-coded position.

**Square taps.** Playable squares report their engine index; light squares,
disabled boards and read-only boards report nothing. Pressing never mutates the
supplied board or changes its own paint. The prototype passes `readOnly`, so
tapping it does nothing.

**Accessibility.** Every square announces its coordinate, dark/light shade,
occupant (`ebony man`, `ivory king`, `empty`) and any supplied state, plus
`disabled` or `read only` mode. The board container no longer groups its
children into one element, so squares remain individually reachable.

**Tests.** 56 new UI tests in six board suites plus a layout helper suite. Total
362 tests in 32 suites.

**Validation (actual).**

| Check | Command | Result |
|---|---|---|
| Clean install | `npm ci` | Pass; 1,277 packages, transitive audit warnings only |
| Typecheck | `npm run typecheck` | Pass, 0 errors |
| Lint | `npm run lint` | Pass, 0 problems |
| Tests | `npm test -- --ci` | 32 suites, **362 tests**, all pass |
| Coverage | `npm test -- --ci --coverage` | Repository 97.97% statements, 95.22% branches; core 97.14% branches; `src/ui` 100% statements |
| Expo health | `npx expo-doctor` | 19/20, known six-package SDK patch drift only |
| Android export | `npx expo export --platform android` | Pass, 2.5 MB Hermes bundle, 1,147 modules |

**Limitations.** Cell size is 23–46 dp on phones and tablets, below the 44 dp
touch-target guideline on many phones; the 12×12 board cannot meet it without
scrolling or zoom, which are out of scope. Only simulated widths are asserted;
a device pass is still required. Board-state visuals are foundations; no
production controller supplies them yet.

**Historical note:** this section records the M4.2 implementation at the time.
The milestone was audited and closed on 2026-12-14; evidence is in the M4.2
closure section above. M4.3 followed.

## M4.1-R1 results — physical-device visual corrections

**Trigger.** The M4.1 prototype was opened on the user's Android phone through Expo Go. The forest, ivory, ebony and bronze direction was accepted as the working design direction, but several labels were clipped and the header and home screen carried too much unused space.

**Root causes found.**

| Symptom | Cause |
|---|---|
| `Und`, `Resta`, `Rule`, `Men` | Four equal control columns left about 60–66 dp per button at 320–360 dp. A single unbreakable word cannot wrap, so Android clipped the tail once the system font scale pushed it past the button width |
| `WAITIN`, `TO` | The status pill competed with the piece/name block in one row and had no no-wrap or shrink policy; one-word labels wrapped and the second line was clipped by the compact panel row |
| `SRI` | The header reserved 64 dp per side and stacked a third line, leaving a narrow brand column; `SRI LANKA` wrapped and only the first line survived the compact height |
| Overall squeeze | Positive letter spacing on tiny uppercase labels widened each glyph run, which made every one of the above worse |

The device font scale was evidently above 1.0. Font scaling was **not** disabled; small chrome is capped at 1.4× and given room to fit.

**Corrections.**

| Area | Change |
|---|---|
| Controls | Two-column grid (`flexBasis: 47%`, 44 dp high) instead of four narrow columns; labels complete, single-line, centred |
| Player panels | Status pill is content-sized and never shrinks; labels are `YOUR TURN` and `WAITING`; the name block yields space and ellipsises instead; bronze active border kept |
| Header | Compact single row: 44 dp back control with a drawn chevron, centred `SRI LANKA` + `Checkers`, 44 dp `?` rules control; full "Sri Lanka Checkers" accessibility label; third line removed |
| Prototype marker | Moved from the header to the footer, still visible |
| Ebony pieces | Token-only contrast lift: body `#24211D`, rim `#4A443B` (was near-black), highlight `#5F574B` |
| Home | Top-aligned scroll content instead of edge-to-edge spreading, larger wordmark with bronze rule, 52 dp primary prototype button, disabled New Game, prototype and version messaging retained |
| Board | Untouched: 12×12, 144 cells, 72 playable, 30 + 30 pieces, same colours, frame and orientation |
| Showcase | Retained for visual approval and documented as development-only, to be removed in M4.3 |

**Responsive reference widths (simulated component contract, not a device pass).**

| Viewport | Board side | Cell |
|---|---:|---:|
| 320 × 640 | 276 dp | 23 dp |
| 360 × 740 | 312 dp | 26 dp |
| 390 × 844 | 348 dp | 29 dp |
| 412 × 915 | 360 dp | 30 dp |
| 480 × 800 | 396 dp | 33 dp |
| 768 × 1024 | 504 dp | 42 dp |
| 640 × 420 (short) | 204 dp | 17 dp |

These are automatic assertions on the computed board size and the presence of complete label strings. They do not prove the absence of pixel-level clipping; only a device pass can. A browser-based simulation was not possible because `react-native-web` is not installed and no dependency may be added without approval.

**Gear overlay.** The circular gear-shaped control in the screenshots is Expo Go's own floating development-menu button. No application code renders a gear or overlay, and nothing device-level was changed.

**Validation (actual).**

| Check | Command | Result |
|---|---|---|
| Clean install | `npm ci` | Pass; 1,277 packages, transitive audit warnings only |
| Typecheck | `npm run typecheck` | Pass, 0 errors |
| Lint | `npm run lint` | Pass, 0 problems |
| Tests | `npm test -- --ci` | 26 suites, **306 tests**, all pass |
| Coverage | `npm test -- --ci --coverage` | Pass; repository 97.85% statements, 94.10% branches |
| Expo health | `npx expo-doctor` | 19/20, known six-package SDK patch drift only |
| Android export | `npx expo export --platform android` | Pass, 2.5 MB Hermes bundle |

**Remaining limitations.** Compact chrome caps font scaling at 1.4×; larger accessibility scales are not supported on the header, panels, controls or badges. The 12×12 board cells remain small on a 320 dp screen by design.

**Outcome:** approved on the user's physical Android device as the working visual direction; M4.2 was authorised next.

## M4.1 results — design system and gameplay prototype

**Scope delivered.** M4.1 establishes the design tokens, the UI component architecture and a static gameplay prototype that renders the engine's own initial position. No engine file, rule value, serialization schema or public API changed, and no new dependency was installed. The full plan is in `docs/M4_IMPLEMENTATION_PLAN.md`.

**Design tokens.** `src/theme/index.ts` now exports `colors`, `board`, `piece`, `spacing`, `radius`, `typography`, `fonts`, `border`, `elevation`, `layout` and an aggregate `theme`. Existing M1 keys were kept so earlier screens compile unchanged. The palette is deep forest green (`#0A1712`), muted green playable squares (`#4C6F55`), cream light squares (`#E7DCC3`), ivory (`#F6EEDA`) and ebony (`#211F1C`) pieces, and antique-gold accents (`#C9A25A`).

**Components created.**

| File | Responsibility |
|---|---|
| `src/ui/components/GameHeader.tsx` | Wordmark, back and rules entry points, prototype marker |
| `src/ui/components/PlayerPanel.tsx` | Side, remaining material, captured count, turn state |
| `src/ui/components/GameBoard.tsx` | 144 squares painted from a board and `BoardGeometry` |
| `src/ui/components/BoardSquare.tsx` | One cell with selected, legal, capture and last-move highlight states |
| `src/ui/components/Piece.tsx` | Ivory/ebony man and king from layered native views only |
| `src/ui/components/GameControls.tsx` | Undo, restart, rules and menu, disabled until implemented |
| `src/ui/components/PieceShowcase.tsx` | Design reference for all four piece appearances |
| `src/ui/screens/GameScreen.tsx` | Prototype composition and measured board sizing |
| `src/ui/viewModel.ts` | Display-only material counts and geometry from a `GameState` |

**Routes.** `app/game.tsx` builds `createInitialState(DEFAULT_RULES)` and passes it to the screen; `app/index.tsx` wires the home screen's **Open board prototype** button. The home screen keeps a disabled **New Game** button and states that gameplay arrives in later steps. The route layer owns navigation; the screen stays presentational and testable without a router.

**Board accuracy.** All 144 cells come from the engine. Checks assert 72 playable dark squares, 72 light squares, 30 ivory men, 30 ebony men, empty middle rows, ivory active, and the four named corners from `BOARD_COORDINATES.md`. A 12×12 board at 360 dp width gives roughly 27 dp cells before the measured slot adjusts them.

**Validation (actual).**

| Check | Command | Result |
|---|---|---|
| Clean install | `npm ci` | Pass; 1,277 packages, transitive audit warnings only |
| Typecheck | `npm run typecheck` | Pass, 0 errors |
| Lint | `npm run lint` | Pass, 0 problems |
| Tests | `npm test -- --ci` | 22 suites, **275 tests**, all pass (28 new UI tests) |
| Coverage | `npm test -- --ci --coverage` | Pass; repository 97.84% statements, 93.30% branches; core 97.14% branches; `src/ui` 100% statements, 100% lines |
| Expo health | `npx expo-doctor` | 19/20 after one rerun; the first attempt hit two transient network/schema errors. Remaining failure is the known six-package SDK patch drift; no dependency changed |
| Android export | `npx expo export --platform android` | Pass, 2.5 MB Hermes bundle, 1,146 modules |

**Known limitations.** No selection, movement, capture highlighting, undo, restart, rules screen, animation, persistence or landscape layout. The board always shows the engine's initial position. The design direction is a proposal pending visual approval. Physical-device testing of M4.1 has not been performed yet.

**Next:** review the prototype on an Android phone, then approve or revise the visual direction. M4.2 starts only on explicit authorisation.

## M3.7 results — engine tests, perft, simulation and final acceptance

**Scope delivered.** M3.7 adds quality assurance only. No production engine file, rule value, serialization schema or public API changed. The full assessment is in `docs/M3_ENGINE_ACCEPTANCE_REPORT.md`.

**New test assets.**

| File | Tests | Purpose |
|---|---:|---|
| `src/core/__tests__/scenarios.test.ts` | 33 | Combined-rule gameplay from initial position through endings, undo and persistence |
| `src/core/__tests__/perft.test.ts` + `perft.ts` | 13 | Deterministic perft utility, verified references and deeper benchmarks |
| `src/core/__tests__/rule-variants.test.ts` | 11 | Branch coverage for alternate rule flags; approved rules unchanged |
| `src/core/__tests__/simulation.test.ts` | 3 | Four seeded bounded games with invariants on every position |
| `src/core/__tests__/performance.test.ts` | 1 | Desktop measurements for generation, apply, undo, status and saving |
| `src/core/__tests__/serialize.test.ts` | +4 | Structural validation branches |

**Verified perft references.** Initial position depth 1 = 11 and depth 2 = 121, both hand-counted. Compulsory chain depth 1 = 1, branching man capture 2, flying-king capture 2, mixed man and king 3, terminal 0. Depths 3 and 4 on the initial position are exploratory engine results (1,222 and 10,053), clearly separated from independent references.

**Simulation.** Four fixed seeds produced 569 legal turns and 573 examined positions. Every position kept 144 cells, valid piece codes, playable-square occupancy, material and captured counts in step, alternating turns, one-ply increments, correct promotion, immutable history, exact undo and equal serialization round trips. Three games ended in a win and one hit the 160-ply cap while active.

**Coverage.** Core: 98.48% statements, **97.14% branches**, 100% functions, 98.48% lines. Repository-wide: 97.54% statements, 95.15% branches. The 90% branch target is exceeded without coverage exclusions. Remaining misses are defensive impossible-state guards.

**Performance observation.** On the desktop test machine, move generation and application stayed below 1 ms per call. Undo averaged 0.002 ms. Deserialization of a 100-ply save averaged about 53 ms because every historical snapshot is re-validated; this is acceptable for explicit loads but should not run during rendering.

| Check | Command | Result |
|---|---|---|
| Clean install | `npm ci` | Pass; 1,277 packages, 22 moderate transitive audit warnings |
| Typecheck | `npm run typecheck` | Pass, 0 errors |
| Lint | `npm run lint` | Pass, 0 problems |
| Tests | `npm test -- --ci` | 16 suites, 247 tests, all pass (65 new core tests) |
| Coverage | `npm test -- --ci --coverage` | Pass; core 97.14% branches, repository 95.15% branches |
| Expo health | `npx expo-doctor` | 19/20; only the known SDK version drift |
| Android export | `npx expo export --platform android` | Success, 2.4 MB Hermes bundle, 1,126 modules |

**Known limitation.** The Expo SDK drift now expects `expo` ~58.1.3, `expo-router` ~58.1.0, `expo-status-bar` ~58.0.6, `@expo/metro-runtime` ~58.0.19, `react-native-screens` ~4.31.0 and `react-native` 0.88.2. No dependency was changed.

**Next:** final approval of M3.7, then a separate authorisation for M4 UI.

## M3.6 results — serialization and public engine API

**Scope delivered.** The engine now serializes and restores complete games, gives every move a stable key, and exposes one public entry point. New modules are `src/core/serialize.ts` (`serialize`, `deserialize`), `src/core/validation.ts` (`moveKey`, `isLegalMove`), `src/core/engine.ts` (`createEngine`, `CheckersEngine`) and `src/core/index.ts`. Existing M3.1 to M3.5 modules were not changed except for two added error codes.

**Serialization format.** Deterministic JSON with format name `sl-checkers-state` and schema version `1`. The envelope stores `rulesVersion`, then `board` (144 cells), `turn`, `quietPlies`, `ply`, `captured` counts, `status`, and the full `history` array. Each history entry carries the same snapshot fields as `PositionSnapshot` (board, turn, quietPlies, ply, captured, status), so undo survives a save and reload. No functions, class instances or runtime-only objects are written, and the original state is never mutated.

**Deserialization validation.** `deserialize` never trusts valid JSON. It rejects malformed JSON, non-string input, wrong format, unsupported schema version (`UNSUPPORTED_SERIALIZED_VERSION`), mismatched rule version (`INVALID_RULES_VERSION`), wrong board length, invalid piece codes, pieces on unplayable squares, invalid colours, negative or non-integer counters, out-of-range captured counts, malformed status shapes, history plies that do not strictly increase or are not older than the current ply, and any status that does not match the recomputed position. All other corruption raises `INVALID_SERIALIZED_STATE`. The restored state is deeply frozen and behaves exactly like the original.

**Public API (`src/core/index.ts`).** Re-exports without duplicating implementations: `createEngine`, `createInitialState`, `legalMoves`, `legalMovesFrom`, `isLegalMove`, `applyMove`, `undo`, `canUndo`, `statusOf`, `serialize`, `deserialize`, `moveKey`. Also exported are `CheckersEngine`, `BoardGeometry`, `PIECE`, `Color`, `PieceCode`, `Square`, `Move`, `GameState`, `GameStatus`, `PositionSnapshot`, `DEFAULT_RULES`, `RULE_SET_VERSION`, the rule interfaces, `EngineError` and `EngineErrorCode`. Board helpers (`createGeometry`, `pieceAt`, `colorOf`, `isMan`, `isKing`, `pieceCode`, `createInitialBoard`, `createEmptyBoard`) and `hasCaptureAvailable` stay available for M4.

**`moveKey`.** Format `from:path:captures:promotes`, with dots inside each square list and `1`/`0` for promotion. It covers start square, full landing path, captured squares in order and promotion, so quiet moves, single captures, multi-capture chains, different king landings and promotion variants all differ. It is pure and does not mutate the move.

| Check | Command | Result |
|---|---|---|
| Clean install | `npm ci` | Pass; 22 moderate audit warnings in transitive packages only |
| Typecheck | `npm run typecheck` | Pass, 0 errors |
| Lint | `npm run lint` | Pass, 0 problems |
| Tests | `npm test -- --ci` | 11 suites, 168 tests, all pass (47 new core tests) |
| Expo health | `npx expo-doctor` | 19/20; only the SDK version check failed on known upstream drift (see note) |
| Android export | `npx expo export --platform android` | Success, 2.4 MB Hermes bundle |

**Tests added.** `src/core/__tests__/serialize.test.ts` (33 tests) covers the envelope, determinism, immutability, quiet moves, captures, multi-capture chains, promotion, king movement, non-zero counters, draw and win status, exact restoration, continued play, full undo history, malformed and non-string input, unsupported versions, missing fields, bad board length, bad piece codes, unplayable squares, bad colours, counters, captured counts, status shapes, status mismatch and corrupt history. `src/core/__tests__/public-api.test.ts` (14 tests) covers the exported functions, rules, errors, `createEngine` end-to-end, `isLegalMove`, and `moveKey` for quiet moves, captures, king landings, promotion and capture order.

**Expo version note (unchanged).** The SDK check still reports upstream drift and now also flags `react-native` 0.88.2 (found 0.88.1): `expo` ~58.1.2 (58.1.1), `expo-router` ~58.0.35 (58.0.34), `expo-status-bar` ~58.0.6 (58.0.5), `@expo/metro-runtime` ~58.0.19 (58.0.18), `react-native-screens` ~4.31.0 (4.30.1). No dependency was changed in M3.6; aligning the versions needs a separate, approved maintenance step.

**Next:** M3.7 only after the user reviews and explicitly authorises it.


## M3.5 results — apply, undo and game status

**Scope delivered.** The engine can now apply a validated legal move, undo an arbitrary number of turns from immutable snapshots, and report game status. `src/core/apply.ts` provides `applyMove(state, move)`, `undo(state)` and `canUndo(state)`; `src/core/status.ts` provides `statusOf(state)` and the shared `opponent(color)` helper. State and snapshots are never mutated: every applied turn returns a new frozen state with a new snapshot, so consecutive undos walk back through prior positions exactly. Captured pieces are removed only after the complete capture chain resolves, promotion happens only when a completed move ends on the promotion row, and the player switches on a successful turn.

**Status detection.** `statusOf` reports elimination victory when the opponent has no pieces, blockade victory when the opponent has no legal moves, the 50-ply draw (25 moves per side with no capture and no man move), and the immediate draw when neither side has any men remaining regardless of king counts. Elimination and blockade take precedence over draw conditions, and further moves are rejected once the game is finished.

**Typed errors.** Invalid moves, illegal moves, finished games and invalid states raise the existing `EngineError` with typed codes, following the M3.1 error conventions.

| Check | Command | Result |
|---|---|---|
| Clean install | `npm ci` | Pass; 1277 packages installed, audit warnings only |
| Typecheck | `npm run typecheck` | Pass, 0 errors |
| Lint | `npm run lint` | Pass, 0 problems |
| Tests | `npm test -- --ci` | 9 suites, 121 tests, all pass (20 new) |
| Expo health | `npx expo-doctor` | 19/20; only the SDK version check failed on known upstream drift (see note) |
| Android export | `npx expo export --platform android` | Success, 2.4 MB Hermes bundle |

**Tests added.** `src/core/__tests__/apply-undo-status.test.ts` covers legal and illegal application, quiet moves, single and multi-capture chains, captured-piece removal timing, end-of-turn promotion, player switching, capture and man-move draw-counter resets, king quiet moves and captures, elimination victory, blockade victory, the 50-ply draw, the king-only draw with unequal king counts, victory precedence over draws, moves rejected after completion, single and multiple undo, exact state restoration, immutable originals and snapshots, and invalid state and typed-error handling.

**Expo version note (unchanged).** The SDK check still reports upstream patch drift; no dependency was changed in M3.5. Aligning the versions needs a separate, approved maintenance step.

**Git.** Commit `46e0742` on `develop` (`feat(core): implement applyMove, undo, and statusOf (M3.5)`), pushed to `origin develop`.

**Next:** M3.6 only after the user reviews and explicitly authorises it.

## M3.4 results — flying kings

**Scope delivered.** `src/core/movegen.ts` now generates flying-king quiet slides and king capture chains alongside the existing man logic. A king slides any distance along a diagonal until an edge or an occupied square. It captures the first enemy on a ray and may land on any empty playable square beyond it, up to the next blocker. Captured pieces stay on the board for the whole chain, cannot be captured twice, block the ray, and the vacated origin remains usable as a landing. Kings change direction between jumps, never promote, and compulsory capture is still applied across the whole side before any quiet move. Move application, undo, status and typed gameplay errors remain out of scope (M3.5).

| Check | Command | Result |
|---|---|---|
| Clean install | `npm ci` | Pass; audit warnings about deprecated transitive packages only |
| Typecheck | `npm run typecheck` | Pass, 0 errors |
| Lint | `npm run lint` | Pass, 0 problems |
| Tests | `npm test -- --ci` | 8 suites, 101 tests, all pass (21 new) |
| Expo health | `npx expo-doctor` | 19/20; only the SDK version check failed on upstream drift (see note) |
| Android export | `npx expo export --platform android` | Success, 2.4 MB Hermes bundle |

**Expo version note (unchanged).** The SDK check still reports upstream patch drift: `expo` ~58.1.2 (58.1.1), `expo-router` ~58.0.35 (58.0.34), `expo-status-bar` ~58.0.6 (58.0.5), `@expo/metro-runtime` ~58.0.19 (58.0.18). It now also reports `react-native-screens` ~4.31.0 (4.30.1) as a minor mismatch. No dependency was changed in M3.4; aligning these needs a separate, approved maintenance step.

**Tests added.** `src/core/__tests__/flying-kings.test.ts` covers quiet slides in all four directions, edge and friendly blocking, captures at a distance, every landing beyond the enemy, occupied landings, two- and three-jump chains with direction changes, a four-jump chain returning to the vacated origin, captured-piece blocking, no double capture, branching chains, compulsory capture between men and kings, deterministic ordering, frozen output and men capturing kings. `src/core/__tests__/fixtures.ts` gained a test-only `stateFromPieces` helper.

**Next:** M3.5 (move application, undo, status, typed errors) only after approval.

## M3.3 results — capture chains and promotion timing

**Scope delivered.** Man capture generation is now a depth-first search for complete chains. Captured pieces stay on the board and block the rest of the sequence, cannot be captured twice, direction may change after every jump, and promotion is evaluated only on the final square. Kings, move application, undo and status remain out of scope by design.

| Check | Command | Result |
|---|---|---|
| Clean install | `npm ci` | Pass; deprecated transitive packages only |
| Typecheck | `npm run typecheck` | Pass, 0 errors |
| Lint | `npm run lint` | Pass, 0 problems |
| Tests | `npm test -- --ci` | 7 suites, 80 tests, all pass (17 new) |
| Expo health | `npx expo-doctor` | 19/20; only the SDK version check failed on upstream patch drift (see note) |
| Android export | `npx expo export --platform android` | Success, 2.4 MB Hermes bundle |

**Expo version note.** `expo-doctor` passed 20/20 with the same `package.json` on 2026-12-08. It now expects newer SDK 58 patches published upstream: `expo` ~58.1.2 (found 58.1.1), `expo-router` ~58.0.35 (58.0.34), `expo-status-bar` ~58.0.6 (58.0.5), `@expo/metro-runtime` ~58.0.19 (58.0.18), `react-native-screens` ~4.31.0 (4.30.1). No dependency was changed in M3.3, per the milestone restriction. Aligning these versions needs a separate, approved maintenance step.

**Tests added.** `src/core/__tests__/capture-chains.test.ts` covers two- and three-jump chains, both colours, direction changes, the captured piece blocking a second jump, branching chains, occupied and off-board landings, friendly pieces mid-chain, promotion only at the end of a completed chain, no promotion when the chain leaves the far row, compulsory capture alongside a non-capturing piece, determinism and immutability. One M3.2 test changed from "withheld until chains exist" to asserting the full chain.

**Next:** M3.4 (flying kings) only after approval.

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

**Known boundary (closed in M3.3).** A jump that a chain would have to continue was withheld, since R8 forbids stopping early and chains were not implemented yet. M3.3 generates the full chain instead.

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

1. Accept or reject M5 on the physical Android device using the checklist in `docs/M5_OFFLINE_GAMEPLAY_ACCEPTANCE_REPORT.md`.
2. After acceptance, push `develop` manually and record the accepted commit.
3. Schedule M6 (sound, settings, save/resume, deferred visual refinements) only when authorised.
4. Keep the in-app rules text aligned with `GAME_RULES.md` v1.0.0 in every future change.
5. Run the local validation sequence at the end of every milestone.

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
