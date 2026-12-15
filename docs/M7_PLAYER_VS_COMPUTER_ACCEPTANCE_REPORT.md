# M7 offline Player vs Computer

15 December 2026. Baseline develop and origin/develop both verified at 673d2b48216806b8ee330ed5b96fd85b913d10d5. M6 accepted for progression. The baseline passed 529 tests in 41 suites.

## Playing

New Game opens Local Multiplayer by default. Choose Player vs Computer, enter an optional name, select a level and press Start Game. Medium is the default computer level. An unfinished match still requires replacement confirmation. You play Ivory from the bottom and move first. Computer is Ebony. The status line shows when the computer is thinking. The level appears below the controls. Local Multiplayer retains the original two-name setup. Online Multiplayer stays disabled.

## How levels work

| Level | Choice | Normal search depth in turns | Extra forced capture turns | Node limit | Search time budget |
|---|---|---:|---:|---:|---:|
| Easy | Random legal move | 0 | 0 | 0 | No search |
| Medium | Short search | 2 | 0 | 350 | 250 ms |
| Hard | Deeper search | 4 | 1 | 2,500 | 850 ms |
| Expert | Deepest search | 7 | 3 | 12,000 | 2,000 ms |

The computer waits 350 ms before starting. Forced single moves need no search. The engine supplies complete legal turns, including every landing in a capture sequence. The search calls the engine to apply each hypothetical move. It discards historical snapshots only in its simulation root. The authoritative game and undo history remain intact.

The opponent explores increasingly deep lines using negamax with alpha-beta pruning. It scores engine wins and draws first, then material, king value, advancement, central position and back-rank guards. Captures and promotions are examined early. Hard and Expert extend forced capture lines past their normal depth. When a limit is reached the last fully searched depth supplies the move. An ordered legal move is available if the first depth cannot finish. A rejected search falls back to the first engine move if still current.

The search yields to the app between engine calls after approximately 7 ms of work. Time limits are targets, not device guarantees. A single engine calculation can exceed a slice. Expert is a bounded opponent with no guaranteed rating or perfect play.

## Safety and compatibility

- During the computer turn, board presses are blocked in both the UI and session. Only the engine commits the move. The board shows the finished turn and uses the existing audio cues. Multi-jumps commit once with one sound per jump.
- A pending reply is invalidated on screen blur, backgrounding, opening a confirmation, restarting or changing position. Reply callbacks check that the original engine position is still current.
- Undo reverses the human turn and any completed computer reply, returning to the previous human choice. Local undo still reverses one turn. Undo remains unavailable during the player's capture chain.
- The existing single slot stores the mode and computer difficulty with the original engine JSON. Existing M6 local saves retain their version 1 shape. Restoring a pending Ebony turn schedules one new search. Transient thinking state is never serialized. Restart and Play Again retain the difficulty. Computer names stay fixed while the human name can be changed in Settings.
- No dependency, engine, board, theme, audio asset, settings schema or workflow changes. No online services. Validation uses mocked native storage and app lifecycle events.

## Device acceptance, pending

Run `npx expo start --clear` and scan the QR in Expo Go. Check Android and iOS where available.

1. Resume an M6 local match. Check both names, turn, captures, audio and single-turn Undo.
2. Try computer setup and cancel replacement. Confirm the old match remains available.
3. Start each of the four levels. Check Ivory starts, the level appears, the player name fits and the board retains its approved appearance.
4. Move and tap rapidly during thinking. Expect one legal reply, no manual Ebony move and responsive controls.
5. Observe compulsory captures, backward jumps, multiple jumps, flying kings and promotion. Verify captures and sounds occur once.
6. Undo during thinking and again after a reply. Check the previous human decision is restored. Test Restart, Cancel and Play Again.
7. Open Rules, background the app and return during thinking. Check only one reply occurs. Use Menu and Android Back, then Continue Game.
8. Close and reopen on an Ebony turn. Verify the same level resumes and plays once. Repeat during a human chain and replay from the last completed turn.
9. Mute and unmute through Settings and the toolbar. Verify both local and computer matches respect the setting.
10. Reach a win or draw, check the ending and confirm a finished match cannot be resumed. Test offline after the bundle loads.

## Local verification

| Check | Result |
|---|---|
| npm ci | Passed, 1,281 packages. Existing deprecations for inflight, glob, whatwg-encoding and ESLint. npm reported 22 moderate advisories. No audit fixes. |
| npm run typecheck | Passed |
| npm run lint | Passed without warnings |
| npm test -- --ci | 43 suites, 562 tests passed, 33 new |
| npm test -- --ci --coverage | All 562 passed |
| npx expo-doctor | 19/20. Existing version differences for Expo, Expo Router, Metro runtime, status bar, React Native and screens. |
| npx expo export --platform android | Passed, 1,193 modules, 35 assets, 2,625,702 byte Hermes bundle. Console colour flag warning. |

| Scope | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| Repository | 96.68% | 92.04% | 96.94% | 96.76% |
| Engine | 98.48% | 97.14% | 100% | 98.44% |
| computer.ts | 97.93% | 97.01% | 83.33% | 98.71% |
| useComputerTurn.ts | 96.15% | 84.21% | 88.88% | 95.65% |
| persistence.ts and settings.ts | 100% | 100% | 100% | 100% |

The navigation and Home expectations were updated for the newly available mode. The restart test now sends an explicit foreground event because the Jest native mock did not supply a real AppState value. No production workaround was needed.

One Node desktop sample after Ivory's first generated opening move returned engine-legal replies in 1 ms (Easy), 13 ms (Medium), 313 ms (Hard) and 1,999 ms (Expert). These figures exclude the 350 ms UI delay. Actual playing strength, touch responsiveness, native storage, Android and iOS lifecycle behaviour and device audio are unverified. No iOS build or remote CI was run.

The earlier standalone M7 brief was unavailable in the accessible history and transfers. This implementation follows the current request and project roadmap. Human Ivory, default Medium, the search budgets and paired Undo are implementation choices for review.
