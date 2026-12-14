# M5 — Fully Playable Offline Two-Player Game: Acceptance Report

Date: 2026-12-14
Branch: `develop`
Base commit before M5: `d959ae1` (`feat(ui): close M4.2 and refine M4.3 production pieces`)
Rules version: 1.0.0 (`docs/GAME_RULES.md`)
Status: **implemented; awaiting physical-device acceptance**

## 1. What this milestone delivers

M5 consolidates the remaining essential M4.4–M4.7 scope into one playable
milestone. The application now runs a complete Sri Lankan Checkers match,
offline and hot-seat, with the frozen R2 wooden identity.

1. New Game starts a fresh match from the approved 12 × 12 starting position.
2. The active side is shown by the player panels and the status line.
3. A tap selects a piece; only engine-derived legal destinations are shown.
4. Ordinary man moves, backward-step captures, flying-king captures and
   promotion all run through the existing engine.
5. Capture is compulsory; when a capture exists only capturing pieces are
   selectable.
6. Multi-captures are progressive: each landing extends the chain, captured
   pieces wait on the board as pending removals, and the move is committed once.
7. The last completed move is marked on both squares.
8. Undo returns the previous engine state, including counters and turn.
9. Restart asks for confirmation; leaving an in-progress match through Menu or
   Back asks for confirmation.
10. Endings show the winner or draw with the engine's reason and offer Play
    Again or Main Menu.
11. The Rules screen mirrors the approved rules and states the version.
12. Development-only UI (piece showcase, prototype labels, technical footer)
    is gone from the gameplay screen.
13. The board receives the largest practical share of the screen.
14. The engine API, behaviour and serialization are unchanged.
15. No network, account, analytics, persistence or new dependency was added.

## 2. Architecture

| Layer | Path | Responsibility |
|---|---|---|
| Engine | `src/core` | The only authority for legality, captures, promotion, turn, endings and undo. Unchanged by M5. |
| Session | `src/state/gameSession.ts` | Pure immutable two-player wrapper: selection, landing prefix, commit, feedback, undo guard, restart. |
| Binding | `src/state/useGameSession.ts` | React hook with functional updates so rapid taps cannot race. |
| View model | `src/ui/gameViewModel.ts` | Highlight priority, instruction message, result copy. |
| Screen | `src/ui/screens/GameScreen.tsx` | Presentational composition and dialog visibility only. |
| Routes | `app/index.tsx`, `app/game.tsx`, `app/rules.tsx` | Navigation and hook ownership. |

A capture chain never calls `applyMove` early. The session filters complete
engine moves by the tapped landing prefix and applies exactly one legal move
when the prefix completes a move. The displayed board is derived, not mutated.

## 3. Work packages A–I

| Package | Content | State |
|---|---|---|
| A | Game controller over the engine | Done |
| B | New Game activation and routing | Done |
| C | Selection, destinations, ordinary movement | Done |
| D | Compulsory capture, chains, flying kings, promotion | Done |
| E | Dynamic panels, turn and captured counts | Done |
| F | Highlighting and last-move marks | Done |
| G | Undo, Restart, Menu and Rules | Done |
| H | Endings, result banner and restart flow | Done |
| I | Tests, documentation and validation | Done |

## 4. Tests

New and rewritten suites:

| Suite | Focus |
|---|---|
| `src/state/__tests__/gameSession.test.ts` | Controller: selection, moves, compulsory capture, branching chains, flying kings, promotion, undo, restart, endings |
| `src/ui/__tests__/GameScreen.flow.test.tsx` | End-to-end taps through `useGameSession` and `GameScreen` |
| `src/ui/__tests__/gameViewModel.test.tsx` | Highlight priority, messages and result copy |
| `src/ui/__tests__/RulesScreen.test.tsx` | Approved rule coverage and version |
| `src/ui/__tests__/GameScreen.test.tsx` | Header, panels, controls, result banner and dialogs |
| `src/ui/__tests__/GameScreen.layout.test.tsx` | Measured board sizing |
| `src/ui/__tests__/GameScreen.responsive.test.tsx` | Small and large screens, font scaling |

`src/ui/__tests__/gameFixtures.ts` builds sparse test positions; it is test-only
and never reachable from the app.

## 5. Validation (actual)

| Check | Result |
|---|---|
| `npm ci` | PASS — 1,277 packages; 22 moderate advisories reported by npm audit, no gate failure |
| `npm run typecheck` | PASS — 0 errors |
| `npm run lint` | PASS — 0 problems |
| `npm test -- --ci` | PASS — 38 suites, 472 tests |
| `npm test -- --ci --coverage` | PASS — repository 95.62% statements, 90.37% branches, 96.84% functions, 95.67% lines; `src/state` 84.56/70.53/89.47/83.78, `src/ui` 98.5/93.87/100/98.5 |
| `npx expo-doctor` | 19/20 — the only failure is the known six-package Expo SDK drift (expo, react-native, expo-router, react-native-screens, expo-status-bar, @expo/metro-runtime); no dependency was upgraded |
| `npx expo export --platform android` | PASS — 1,156 modules, 2.5 MB Hermes bundle, 26 assets |

The Expo SDK drift is pre-existing and deliberately left alone: dependency
upgrades were out of scope for M5. The Android export proves the app bundles.

Coverage moved from 98.04% statements at M4.3 to 95.62% because the new
controller and its branches are included; the engine stays at 98.48% statements
and the whole `src/ui` layer at 98.5%. Uncovered controller lines are secondary
feedback branches and fallback guards; selection, chains, commit, undo, restart
and endings are exercised end to end by the flow suite.

## 6. Physical-device acceptance checklist

Install/open the current build on the Android phone with no network connection,
then confirm each item:

1. Home shows the wooden layout; **New Game** opens the board.
2. Ivory moves first; both panels show 30 pieces and the correct turn.
3. Tapping an Ivory piece highlights it and its destinations.
4. A move updates the panels, the turn and the last-move marks.
5. A position with a capture will not allow a quiet move.
6. A multi-capture can be walked landing by landing; captured pieces dim.
7. A man reaching the far row becomes a Dama and the message says so.
8. A king can fly and capture at a distance.
9. Undo restores the previous position and counters.
10. Restart asks first; Cancel leaves the match untouched.
11. Menu and the header Back ask before abandoning an in-progress match.
12. The Rules screen opens, reads correctly and returns.
13. Playing to a win or draw shows the result and both follow-up actions.
14. Play Again resets the board; Main Menu returns home.
15. No development labels, technical footer or piece showcase appear.

## 7. Known limitations

- Cells remain 23–46 dp on common phones, below the 44 dp touch-target
  guideline; a different presentation is needed to fix it.
- A match lives only in memory; closing the app loses it. Persistence is M6.
- There are no sound effects, animations, haptics or theme selection yet.
- `PieceShowcase.tsx` remains in the source tree as an internal design
  reference but is not mounted by the app.
- The six-package Expo SDK drift remains until a deliberate upgrade milestone.

## 8. How to run

```
npm ci
npm run typecheck
npm run lint
npm test -- --ci
npx expo start
```

Scan the QR code with Expo Go on the Android phone. The game needs no network
after the bundle is loaded.
