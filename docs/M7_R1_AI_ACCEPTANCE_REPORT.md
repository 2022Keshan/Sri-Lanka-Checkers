# M7-R1 | Offline computer opponent acceptance

15 December 2026 | Local validation | Device approval pending

## Scope and evidence

The baseline was develop at ee994cd, with 562 passing tests across 43 suites. The remote develop ref was 673d2b4. The original [M7 report](M7_PLAYER_VS_COMPUTER_ACCEPTANCE_REPORT.md) describes the earlier implementation. This review uses the supplied R1 requirements.

| Requirement | Finding and action |
|---|---|
| Four levels and legal turns | Retained the engine legal move list, full-turn simulation and existing budgets. Added optional measurement and a lower node ceiling for repeatable tests. |
| Colour choice | Previously fixed to human Ivory. Added Ivory, Ebony and Random. The draw happens on confirmed start. Ivory always opens and the board orientation stays fixed. |
| Saves and controls | Store the actual computer side in the match envelope. Missing side means Ebony on old computer saves. Local saves keep their shape. Settings edits the human name. Restart and Play Again both use the same restart callback and retain the side and level. |
| Undo | Before a reply, reverse the human turn. After a reply, reverse both turns. Protect an isolated computer opening from Undo. Local Multiplayer retains single-turn Undo. |
| Responsiveness | Existing cooperative search verified in computer.ts. The turn hook now also cancels staged jumps. Board input is blocked in the screen and session controller. |
| Multiple captures | Previously shown as a single change. Preview the origin, then successive landing prefixes at 280 ms intervals. Mark pending removals and play one jump cue at each landing. The final landing commits the whole move once and includes any promotion or ending cues. |
| Easy | Replaced uniform selection with one ticket per legal turn plus two for promotion and one per capture beyond the shortest available line. No lookahead. A weaker move remains possible. |
| Preserved | Rules v1.0.0, 12 by 12 board, 30 pieces per side, engine serialization, visual theme, audio assets, settings schema and dependencies unchanged. |

## Execution and cancellation

The 350 ms thinking delay only schedules the turn. Medium, Hard and Expert use iterative deepening with alpha-beta pruning. The generator yields control to its driver before expanding each edge. The driver checks cancellation and budget and returns to the event loop through a zero-delay timer after about 7 ms of work. This runs on the JavaScript thread. A single engine operation, including legal move generation, can exceed the slice. There is no hard frame-time guarantee.

| Level | Normal depth | Extra capture plies | Node ceiling | Time ceiling |
|---|---:|---:|---:|---:|
| Easy | 0 | 0 | 0 | No tree search |
| Medium | 2 | 0 | 350 | 250 ms |
| Hard | 4 | 1 | 2500 | 850 ms |
| Expert | 7 | 3 | 12000 | 2000 ms |

A timed-out search uses the last complete iteration or the first ordered legal move. A rejected search falls back to a legal move only while current. Undo and restart replace the position. Dialogs, loss of focus, unmount and backgrounding invalidate the generation and clear the timer and preview. A live foreground turn can start again. The session also checks position identity before accepting a reply. Only completed turns are saved, so an interrupted chain replays from its start.

## Seeded matches

Run `node docs/m7-benchmark.cjs` from the project root with Node 24 and the locked development dependencies. Each pairing uses the initial board and positions reached by 48, 86 and 112 legal plies of seeded play. The linear congruential generator uses seed 714 plus the offset for starting positions and 914 plus the offset for play. Each level takes each colour on each board. Each game has a further 180-ply limit.

For repeatability the benchmark freezes the search clock, skips UI waits and limits Medium, Hard and Expert to 60, 200 and 550 nodes per turn. Easy uses the production ticket draw. These caps keep the comparison practical and differ from production. Every move is checked with isLegalMove and applied through the engine. Either an illegal move or an exception stops the run.

| First level vs second | Started | Engine endings | Wins | Losses | Draws | Limited | Wins / ended |
|---|---:|---:|---:|---:|---:|---:|---:|
| Medium vs Easy | 8 | 7 | 6 | 1 | 0 | 1 | 85.7% |
| Hard vs Medium | 8 | 8 | 8 | 0 | 0 | 0 | 100% |
| Expert vs Hard | 8 | 5 | 4 | 1 | 0 | 3 | 80% |
| Expert vs Easy | 8 | 8 | 8 | 0 | 0 | 0 | 100% |

28 engine endings, four capped games, zero illegal moves and zero runtime failures. The capped games were Medium as Ivory from the opening against Easy, Expert in both colours from the opening against Hard, and Expert as Ivory from ply 48 against Hard. No consistent inversion appeared. This small sample cannot establish a rating or guarantee the order on other boards.

| Level vs opponent | Calls | Mean ms | Max ms | Mean nodes | Mean / peak depth | Exhausted |
|---|---:|---:|---:|---:|---:|---:|
| Medium vs Easy | 438 | 5.40 | 30.91 | 43.3 | 1.10 / 2 | 56.2% |
| Easy vs Medium | 436 | 0.086 | 1.42 | 0 | 0 / 0 | 0% |
| Hard vs Medium | 372 | 19.22 | 62.62 | 143.4 | 1.40 / 4 | 71.5% |
| Medium vs Hard | 368 | 4.67 | 18.99 | 45.0 | 1.25 / 2 | 52.2% |
| Expert vs Hard | 530 | 37.67 | 191.18 | 448.5 | 2.07 / 7 | 81.3% |
| Hard vs Expert | 529 | 12.66 | 45.08 | 161.7 | 1.70 / 4 | 80.0% |
| Expert vs Easy | 306 | 75.70 | 552.56 | 415.4 | 1.75 / 7 | 75.5% |
| Easy vs Expert | 302 | 0.079 | 1.25 | 0 | 0 / 0 | 0% |

Desktop wall times include concurrent validation load. They measure whole decisions, not frame stalls. Nodes count search expansion yields. Depth counts completed iterations before capture extensions. All calls including forced moves enter the averages. Exhaustion is the percentage hitting the benchmark node limit. Timing varies across runs.

## Tactical and lifecycle checks

The existing computer suite covers compulsory backward captures, flying kings, a winning promotion chain and safe promotion. The added aiAcceptance suite checks all levels on a branching capture, a forced win, an exchange, blockade, king-only and quiet draws. Medium through Expert select the two-piece branch over a one-piece capture. Easy is tested with controlled draws across both promotion and capture alternatives. The M7R1 UI suite exercises both Random outcomes, human Ebony, duplicate foreground events, protected opening, restart, undo, stale promises, navigation, background, a failed search, interrupted presentation and terminal suppression.

## Validation

| Command | Exit | Result |
|---|---:|---|
| npm ci | 0 | 1281 packages installed. 22 moderate advisories. No audit fixes. |
| npm run typecheck | 0 | Passed |
| npm run lint | 0 | Passed |
| npm test -- --ci | 0 | 45 suites, 583 tests passed, 21 new tests |
| npm test -- --ci --coverage | 0 | Same 583 passed |
| npx expo-doctor | 1 | 19/20. Existing mismatches in expo, expo-router, expo-status-bar, @expo/metro-runtime, react-native and react-native-screens |
| npx expo export --platform android | 0 | 2.6 MB Hermes bundle, 1193 modules, 35 assets |

| Scope | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| Repository | 96.84% | 92.32% | 97.36% | 97% |
| Core | 98.48% | 97.14% | 100% | 98.44% |
| computer.ts | 98.14% | 95.77% | 88.23% | 98.85% |
| useComputerTurn.ts | 97.56% | 93.75% | 100% | 100% |

Turn coordination branch coverage increased from 84.21% to 93.75%, exceeding 90%. Core coverage was maintained without changing coverage exclusions.

## Physical acceptance still needed

1. Run `npx expo start --clear` and open the game in Expo Go. Check all four levels, both assigned colours and Random. Verify that only Ivory opens, the board stays locked while thinking and the correct name is editable.
2. On Expert, try Undo, Restart, Rules, Menu, background and resume while thinking. Verify responsive controls, no stale move and only one eventual reply. Reopen a saved game during a computer turn.
3. Observe a multi-jump. Check origin, landings, pending pieces, one sound per jump, mute, promotion and final removal. Interrupt a second sequence, then resume. Confirm no partial save or duplicate turn.
4. Verify paired Undo, the protected opening, colour retention after Restart and Play Again, and both ending screens. Check local play, single Undo, names, sound, old saves and offline play after loading.

No physical-device frame timing, iOS build or remote CI was verified. No publication or subsequent milestone is included.
