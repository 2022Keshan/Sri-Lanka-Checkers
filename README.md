# Sri Lanka Checkers

A mobile implementation of **traditional Sri Lankan Dam (checkers)** on a **12×12 board**, built with React Native and Expo in TypeScript.

| | |
|---|---|
| Project | Sri Lanka Checkers |
| Board | 12 × 12, 30 pieces per player |
| Variant | Traditional Sri Lankan checkers — approved family rules v1.0.0 |
| First platform | Android |
| Stack | React Native 0.88 + Expo SDK 58 + TypeScript |
| First game mode | Offline two-player (hot-seat) |
| Repo | https://github.com/2022Keshan/Sri-Lanka-Checkers |
| Status | [M10 Android release preparation](docs/M10_RELEASE_READINESS_REPORT.md) is local. Standalone testing pending. |

## Android release preparation

The offline feature set is frozen. See the [build guide](docs/ANDROID_BUILD_GUIDE.md), [device checks](docs/ANDROID_DEVICE_ACCEPTANCE_CHECKLIST.md), [release issues](docs/RELEASE_BLOCKERS.md) and [Play checklist](docs/GOOGLE_PLAY_RELEASE_CHECKLIST.md). The provisional ID and starter imagery must be resolved before distribution. Expo export alone produces no installable application.

## Review offline matches

Open History to filter the latest 200 completed games on this device. Tap a result for both colours, counts, elapsed play and replay. Replay steps by completed turn and cannot replace the live game. Delete match and Clear history require confirmation. Uninstalling or clearing app data can remove all local records.

Statistics reads those same results. The human win rate divides wins by all retained computer games including draws. Local results count colours separately. Removing results or reaching the limit changes totals and streaks.

## Gameplay assistance

Use the lightbulb during a human turn to see a suggestion. Start at the star and follow the numbered landings. The coordinate line lists the full path. You still choose and play the move. A C marks the computer's last destination.

Settings includes sound, hints, move animations, reduced motion and optional short Android vibrations. System reduced motion takes priority. Resetting preferences keeps the saved match.

## Rules are approved

The game is a **modern family variant** of Sri Lankan Dām on a 12×12 board with 30 pieces per player. The 21 approved rules, the deliberate differences from Parker's 1909 game and the 16 logged decisions are in [docs/GAME_RULES.md](docs/GAME_RULES.md) (version 1.0.0). `src/core/rules.ts` holds the frozen rule set.

## Documentation

| Document | Purpose |
|---|---|
| [docs/PROJECT_ARCHITECTURE.md](docs/PROJECT_ARCHITECTURE.md) | Layers, modules, data flow, folder layout |
| [docs/GAME_RULES.md](docs/GAME_RULES.md) | Approved rules, decisions, sign-off checklist |
| [docs/DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md) | Milestones, tasks, acceptance criteria |
| [docs/TECHNICAL_DECISIONS.md](docs/TECHNICAL_DECISIONS.md) | Architecture decision records (ADRs) |
| [docs/LOCAL_VALIDATION.md](docs/LOCAL_VALIDATION.md) | Mandatory local check sequence before any merge |
| [docs/BOARD_COORDINATES.md](docs/BOARD_COORDINATES.md) | Normative index, row, column and algebraic mapping |
| [docs/M1_IMPLEMENTATION_PLAN.md](docs/M1_IMPLEMENTATION_PLAN.md) | M1 plan and what was actually built |
| [docs/M2_IMPLEMENTATION_PLAN.md](docs/M2_IMPLEMENTATION_PLAN.md) | M2 rules-approval plan and outcome |
| [docs/M4_IMPLEMENTATION_PLAN.md](docs/M4_IMPLEMENTATION_PLAN.md) | M4 visual identity and production board plan |
| [docs/M5_OFFLINE_GAMEPLAY_ACCEPTANCE_REPORT.md](docs/M5_OFFLINE_GAMEPLAY_ACCEPTANCE_REPORT.md) | M5 scope, validation and device checklist |
| [docs/PROGRESS.md](docs/PROGRESS.md) | Current status and progress report |

## Repository layout

```
app/                 Expo Router screens (routing only)
  _layout.tsx        Root stack, safe area, status bar
  index.tsx          Home route -> src/ui/screens/HomeScreen
src/
  ai/                Offline opponent and difficulty budgets
  core/              Pure game engine: rules, movegen, apply, undo, status
  state/             Gameplay session, local saves and preferences
  ui/                Components, screens and the game view model
  theme/             Colours, spacing, type tokens
assets/              Icons, splash images and original sound effects
docs/                Project documentation
.github/workflows/   Retained workflow, disabled; validation is local
```

## Getting started

Requirements: Node.js 24.x, npm 11.x. No Android SDK is needed for the checks below.

```bash
npm install
npm start            # Expo dev server (QR code for Expo Go)
npm run android      # Expo dev server targeting an attached device/emulator
npm run typecheck    # tsc --noEmit
npm run lint         # ESLint, including layer-boundary rules
npm test             # Jest: core (node) + UI (jest-expo)
npm run test:core
npm run test:ui
```

### Validating a milestone

Validation is local. GitHub stores code only; its Actions workflow is disabled.

```bash
npm ci
npm run typecheck
npm run lint
npm test -- --ci
npm test -- --ci --coverage
npx expo-doctor
npx expo export --platform android   # when config, deps or UI change
```

See [docs/LOCAL_VALIDATION.md](docs/LOCAL_VALIDATION.md) for what each step proves and how results are recorded.

### Running on a phone

1. Install **Expo Go** on an Android phone.
2. Run `npm start` on this machine and scan the QR code with the phone on the same network.
3. Choose New Game and select Local Multiplayer or Player vs Computer. Set names and, against the computer, select Easy, Medium, Hard or Expert. Tap Start Game.
4. Choose Ivory, Ebony or Random. Ivory opens, including when it belongs to the computer. Undo returns to your previous decision. In Local Multiplayer it still reverses one turn. Continue Game restores the saved mode, sides and difficulty. Settings controls sound and names. How to Play explains the rules.

One local match and its undo history live in unencrypted AsyncStorage. Each completed turn is saved. An interrupted capture restarts from the previous committed position. Clearing app data removes saves and preferences.

This manual device check is required for each UI milestone; Android SDK/emulator is not installed on the current machine.

## Working rules

1. Never assume game rules. Unresolved rules are documented, not guessed.
2. Game logic stays separate from UI. `src/core` must never import React, React Native, Expo, `src/ui` or `src/state` — enforced by ESLint and a unit test.
3. Existing working code is never deleted without approval.
4. Everything goes through Git; `main` stays releasable.
5. Important functionality is tested.
6. Work happens in small, verifiable milestones.

## Licence

Not yet decided.
