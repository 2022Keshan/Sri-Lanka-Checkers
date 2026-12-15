# M9 | Match history, statistics and replay

15 December 2026 · Local validation on Windows · Physical acceptance pending

## Evidence and scope

Local develop and origin/develop both pointed to M8 at 11b6cc1 before edits. Local and remote main pointed to 330ee4d. M7-R1 at fb58525 is the parent of M8. Its acceptance was explicitly recorded in the M8 conversation. The M8 report still has a RESULTS placeholder and lists device checks as pending. The serial baseline independently confirmed 46 suites and 602 tests in 84.932 seconds. No device acceptance is inferred from publication.

No changes to engine code, rules v1.0.0, the engine serialization format, AI, sound, tactile feedback, dependencies, workflows, tsconfig.json or .openbot/. The two new routes are local. No account, service or network connection is needed to read saved results.

## Saving a completed game

The existing library accepts commits only from the current engine reference. A terminal status must also be confirmed by statusOf. A result includes the ID, mode, names by colour, computer colour and difficulty where applicable, creation and completion timestamps, active milliseconds, winner or draw, ending reason, completed turns, pieces captured by each colour, remaining counts, rules version and replay data.

A new match or restart creates a time, random and sequence based ID. A restart discards unfinished play. Play Again preserves the finished result. Undo from an ending removes its result, keeps the ID and resumes timing. Re-finishing replaces the result by ID. Loading a terminal save never re-appends it, so deleted results stay deleted. If an unfinished save and result conflict on load, the active save wins.

The existing version 1 sl.match envelope adds optional ID, elapsed duration and committed paths outside the engine. Older saves derive an ID from creation time and begin with zero measured time. sl.settings is independent. While the game route has focus and the app is active, performance.now measures elapsed time including computer thinking. Commits, loss of focus and background events checkpoint time. Duplicate transitions are ignored and negative intervals clamp to zero. Finishing stops the clock. On-board confirmation dialogs remain part of play time. Wall time supplies dates and may reflect device clock changes.

## Retention and storage

sl.history is a separate version 1 JSON envelope in local AsyncStorage. Summary and replay have independent checksums for accidental corruption. Invalid summaries are skipped, duplicate IDs collapse and replay damage leaves the summary usable. An invalid envelope yields a warning. The newest 200 results by completion time survive. Each key serializes writes and coalesces pending changes. Failed writes warn and retry on flush. A failed initial history read is retried before merging new results to avoid overwriting unseen rows.

A seeded desktop experiment started 200 games at the production opening and chose legal moves with seed 12345. All 32,328 turns and the initial boards matched the engine snapshots on replay. The longest game had 244 turns. The combined history measured 393,745 UTF-8 bytes with sample names and timestamps. This measures JSON only. Native storage overhead, current save and settings are additional. A replay is limited to 6,000 characters per game to bound the single storage value. Oversized or ambiguous legacy games keep their summary without replay.

## History, statistics and replay

Home keeps Continue when available and New Game first. History uses a virtualized list with all, local, computer and four difficulty filters. Select a match for details. Deleting one or clearing all requires confirmation and changes only history. Statistics recalculates from retained rows with no permanent player identity.

Human wins divided by all completed computer games, including draws, gives the win percentage. Empty groups show zero. Each level uses its own games. Wins count against the saved computer colour. Scan computer results oldest first, adding one per win and resetting on a loss or draw. The last run is current and the maximum is best. Local totals count Ivory and Ebony wins and draws separately. Average active time equals the group's total milliseconds divided by completed matches. The display truncates fractional seconds.

Replay stores the engine-serialized opening and each origin plus ordered landings. For older turns it accepts a unique legal transition matching the next saved board. Opening details reconstructs frames through deserialize, legalMovesFrom and applyMove, checking the ending and turn count. Replay steps one complete turn at a time. A multi-jump shows its full coordinate path and completed position. The board uses existing motion preferences and read-only squares. Playback advances every 1.3 seconds, suspends in background and cancels on seeking or exit. No live session controller, search or save callback runs here.

## Test reliability

The original seven-worker run under load timed out in four first-render tests, leaving 598 passing. A diagnostic run with open-handle detection had one initial render timeout and no leaked handle report. Those diagnostics overlapped for part of their runs. Free physical memory fell to about 600 MB. The isolated serial run passed. The evidence points to contention during renderer startup. It does not isolate CPU from memory pressure or prove the absence of timer leaks. Jest now uses at most two workers. No timeouts, test exclusions or coverage exclusions changed. The existing single-load assertion now verifies all three exact storage keys once.

## Local validation

| Command | Observed result |
|---|---|
| `npm ci` | 1,281 packages installed from lockfile |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed without warnings |
| `npm test -- --ci` | 48 suites, 641 tests passed with two workers, 81.624 s |
| `npm test -- --ci --runInBand --coverage` | 48 suites, 641 passed, 115.316 s |
| `npx expo-doctor` | 19 of 20 checks passed. SDK dependency check failed |
| `npx expo export --platform android` | Passed. Hermes 2,670,655 bytes, 1,204 modules and 35 assets |

The two new suites add 39 tests covering terminal results, undo, legacy paths, corruption, write failures, deletion, timing, statistics, filters, confirmations and replay. All 602 existing tests remain. No new dependencies or automatic fixes. Existing npm deprecations and 22 moderate advisories remain. Expo Doctor flagged expo-router, react-native-screens, @expo/metro-runtime, expo, expo-status-bar and react-native. Metro warned that FORCE_COLOR overrides NO_COLOR in console output. The Android export is a bundle check only.

| Scope | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| Repository | 96.86% | 93.60% | 97.33% | 97.35% |
| Core | 98.48% | 97.14% | 100% | 98.44% |
| History logic | 100% | 97.33% | 100% | 100% |
| Persistence | 96.79% | 95.23% | 100% | 99.24% |
| Statistics | 100% | 100% | 100% | 100% |
| Replay logic | 100% | 95.65% | 100% | 100% |
| History and statistics UI | 93.84% | 96.07% | 96.77% | 94.33% |
| Replay UI | 96.55% | 90.90% | 100% | 100% |

## File inventory

- Added app/history.tsx, app/statistics.tsx, src/state/history.ts, src/state/replay.ts, src/state/stats.ts, src/ui/screens/History.tsx and src/ui/screens/Replay.tsx.
- Added src/state/__tests__/history.test.ts, src/ui/__tests__/M9.test.tsx and this report.
- Updated app/game.tsx, app/index.tsx, src/state/persistence.ts, src/state/useGameSession.ts, src/state/__tests__/persistence.test.ts, src/ui/screens/HomeScreen.tsx, src/ui/screens/Preferences.tsx and jest.config.js.
- Updated README.md, docs/PROGRESS.md, docs/DEVELOPMENT_ROADMAP.md, src/state/README.md and src/ui/README.md.

## Expo Go acceptance

Run `npx expo start --clear` from the repository and open the project in Expo Go. Use disposable test history for the deletion checks.

1. Finish a named Local Multiplayer game. Note colours, outcome, turns and counts.
2. Finish a computer game as Ebony and another as Ivory. Note difficulty and human wins.
3. Open History. Verify newest first, all filters, names, dates and results.
4. Compare details with the endings, including counts, turns and reasons.
5. Check each difficulty and separate local colour totals.
6. Divide human wins by all completed computer matches, including draws. Compare streaks.
7. Time a game while visiting Rules, Home and the background. Confirm only active play and computer thinking count across Continue.
8. Replay a match with captures and promotion. Check first, previous, next, final, play, pause, exit, Back and reduced motion.
9. Leave an unfinished game saved, replay another result and verify Continue restores the unchanged board and Undo.
10. Close and reopen the app.
11. Check history, statistics and preferences persist.
12. Cancel deletion once, then confirm deletion of one test result.
13. Check that totals, win rate and streaks reflect the removal.
14. Cancel and then confirm clearing all test results. Check the empty state and zero totals.
15. Confirm the active match and settings survive both operations.
16. Recheck both modes, four levels, colours, Undo, Restart, Play Again, hints, movement, audio, Android vibration, kings, forced chains, draws and offline use.

## Release readiness

Ready for device review. Public release remains pending. Native AsyncStorage, physical Android and iOS, screen sizes, real timing and playback smoothness need device checks. No iOS build or remote CI ran. A force-stop before a checkpoint can lose elapsed time. Match and history are separate asynchronous writes, so interruption or persistent storage failure can lose a recent result. Clearing app data removes local records. Deletion and retention permanently change computed statistics. No later milestone started.
