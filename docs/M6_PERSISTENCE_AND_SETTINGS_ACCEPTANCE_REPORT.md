# M6 save, resume, settings and game modes

15 December 2026. M5 and M5-R1 accepted. M6 implementation on develop awaits device acceptance. The local and remote baseline was 0128809. Before implementation, all 485 tests in 39 suites passed. Existing limitations included memory-only play and preferences, phone cells under 44 dp and six SDK package mismatches. No engine defect was identified. The existing local tsconfig.json edits and untracked .openbot directory were kept out of the commit.

## Navigation

Home waits for the saved match and settings before offering actions. Continue Game opens an unfinished position directly. New Game opens a single setup page with Local Multiplayer available. The computer and online cards have disabled accessibility states and no navigation handlers. Ivory starts below Ebony. Optional names collapse whitespace, are limited to 20 characters and fall back to the colour names. The colour precedes the custom name so truncation preserves identity.

Start Game creates the engine position before replacing the active slot. If a save exists or could not be read, Cancel protects it and Start New Game confirms replacement. The setup route is replaced by the game. Repeated taps are locked until the route regains focus.

Menu, the header arrow and Android Back share the same leave action. In a match with progress, the prompt explains autosave. Rules opens above the current route and preserves even a pending chain. Restart and Play Again create a fresh position with the same names. Completed games retain the engine result and cannot be continued from Home.

## Local data

The approved [AsyncStorage 2.2.0](https://docs.expo.dev/versions/v58.0.0/sdk/async-storage/) package uses the MIT licence. Expo SDK 58 and Expo Go support it on Android and iOS. There is one direct addition and two transitive additions, is-plain-obj and merge-options. Storage is local and unencrypted. There are no accounts or network services.

| Key | Version 1 fields |
|---|---|
| sl.match | version, rules, mode, names, created, saved, engine, check |
| sl.settings | version, sound, names |

The match includes rules version 1.0.0, local mode, names by colour, creation and last-save times in Unix milliseconds and the exact engine serialize output. That string holds the whole position, status, counters and undo snapshots. A checksum detects accidental record damage. It provides no protection against intentional editing. Loading verifies the envelope, calls the existing deserialize API and checks that every completed ply has a history entry. Invalid data never becomes a repaired position. The user sees a recovery message and can start over.

Each completed move, final jump, undo, fresh match, confirmed restart or current-name change queues the latest record. Each key permits one asynchronous write at a time. Newer pending revisions supersede older pending revisions. Callbacks referencing a replaced position are ignored. Menu, route blur and app backgrounding flush pending work without duplicating completed writes. Temporary selections, intermediate landings and dimmed captures never enter the engine save. Replay an interrupted chain from the last committed turn.

Settings start with sound on and Ivory and Ebony as defaults. Invalid or old settings fall back to these defaults. The toolbar and Settings use a two-way sound binding initialized before audio preload. Apply future game names affects only subsequent setups. Apply current match names updates the active slot. Reset requires confirmation and leaves the saved match intact.

## Constraints and M7 readiness

Failed writes leave the live game usable, display a warning and retain the latest pending value for retry. If storage remains unavailable or the OS kills the app before a write completes, a previous save may remain or the latest change may be absent. A damaged single slot has no backup. Clearing app data loses both records. Undo has no app-imposed move cap, but history is subject to device storage limits. The saved position excludes transient tap feedback and last-move decorations. Expo Go may need a development connection to reload the bundle.

Mode values local, computer and online sit outside the rules engine. Only local is accepted by the M6 loader. Future computer play needs its own controller and validation of computer configuration. No AI, network play, ads or M7 implementation is included.

## Physical-device acceptance, pending

Run `npx expo start --clear` and open the QR in compatible Expo Go. Keep the same project and app data during relaunches. Repeat on Android and iOS where available.

1. Select New Game and verify Local Multiplayer is available. Verify the two Coming Soon cards do nothing.
2. Enter two custom names and start. Check Ivory at the bottom moves first.
3. Play several turns including captures. Record the position, counts and active side.
4. Use Menu to return home. Repeat using Android Back, checking Cancel as well.
5. Choose Continue Game once and try rapid taps.
6. Compare the board, names, kings and captured counts with the recorded position.
7. Check the correct side moves next. Open and close How to Play without losing the position.
8. Background, fully close and reopen the app using the same bundle.
9. Resume the exact match. Repeat after closing during a capture chain. Replay the full chain from the previous completed turn.
10. Undo multiple turns, reopen and verify the undone position persists.
11. Mute in the toolbar and check Settings agrees.
12. Close and reopen the application.
13. Confirm mute remains active, including on the first button press.
14. Enable sound in Settings, verify the speaker and listen for moves.
15. Change future names. Verify the existing players stay unchanged. Test current-name editing separately. Cancel replacement, resume, then confirm replacement.
16. Cancel Restart, then confirm it. Verify a fresh position and empty undo history after reopening.
17. Cancel Reset to Defaults, then confirm. Verify settings reset without clearing the match.
18. After bundle and assets load, disconnect and test play, Menu and Continue.
19. Finish a win and a draw. Check Play Again and Main Menu. Neither completed match should appear under Continue Game.
20. Compare board dimensions, all 144 cells, starting pieces, highlights, control icons and audio with M5-R1. Repeat a relaunch after device restart if available.

## Automated verification

| Check | Result |
|---|---|
| npm ci | Passed. 1,281 installed. 22 moderate advisories. Deprecations for inflight, glob, whatwg-encoding and ESLint. No automatic fixes. |
| npm run typecheck | Passed after supplying the typed hardware Back event in the test. |
| npm run lint | Passed without warnings. |
| npm test -- --ci | 41 suites, 529 tests passed, 44 added. |
| npm test -- --ci --coverage | Same 529 passed. No exclusions changed. |
| npx expo-doctor | 19/20. Existing version drift in expo-router, react-native-screens, @expo/metro-runtime, expo, expo-status-bar and react-native. |
| npx expo export --platform android | Passed. 1,191 modules, 35 assets and 2,612,477 bytes of Hermes bytecode. Console colour flags conflicted, with no export failure. |

| Scope | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| Repository | 96.50% | 91.57% | 97.74% | 96.56% |
| Engine | 98.48% | 97.14% | 100% | 98.44% |
| persistence.ts | 100% | 100% | 100% | 100% |
| settings.ts | 100% | 100% | 100% | 100% |
| bindSound.ts | 100% | 100% | 100% | 100% |
| Preferences.tsx | 100% | 86.66% | 100% | 100% |

The initial failure expected the prior memory-only message. Three M5-R1 test files now expect the new Home, How to Play and auto-save wording. Other engine and gameplay assertions remain intact. Tests use an in-memory storage adapter. The native storage module, full navigation stack, device restart, background timing and physical audio remain device checks. No iOS build or remote CI was run.
