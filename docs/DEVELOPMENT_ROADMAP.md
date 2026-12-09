# Development Roadmap

Status: in progress
Current milestone: **M3 in progress - M3.1 to M3.3 complete, M3.4 awaiting go-ahead**

Each milestone is small enough to review in one pass and ends with something demonstrable. No milestone starts before the previous one is accepted.

## Validation strategy

Development and validation are local. Every milestone must run, in order, `npm ci`, `npm run typecheck`, `npm run lint`, `npm test -- --ci` and `npx expo-doctor`, plus `npx expo export --platform android` when dependencies, config, routing or UI change; UI milestones also need an Expo Go device check. Results are recorded per milestone and never carried forward. GitHub is version control only, and its Actions workflow is disabled (ADR-014). The full procedure is in `docs/LOCAL_VALIDATION.md`.

## Overview

| # | Milestone | Outcome | Depends on |
|---|---|---|---|
| M0 | Architecture & documentation | This document set, approved | — |
| M1 | Project scaffold | Expo app boots on Android, lint + tests run locally | M0 |
| M2 | Rules approval | Signed `GAME_RULES.md`, `RuleSet` frozen to v1 | M0, user input |
| M3 | Core engine | Fully tested pure engine, no UI | M1, M2 |
| M4 | Playable offline game | Two-player hot-seat on device | M3 |
| M5 | Polish & persistence | Sound, themes, save/resume, undo | M4 |
| M6 | Android beta & release | Signed AAB, Play Store listing ready | M5 |
| M7 | Post-v1 | AI opponent, online play, iOS | M6 |

## M0 — Architecture & documentation

Deliverables: `README.md`, `docs/PROJECT_ARCHITECTURE.md`, `docs/GAME_RULES.md`, `docs/DEVELOPMENT_ROADMAP.md`, `docs/TECHNICAL_DECISIONS.md`, `docs/PROGRESS.md`, git repository initialised.

Acceptance: architect's proposal approved by the user; open rule questions acknowledged.

## M1 — Project scaffold

**Status: complete (2026-12-05).** Delivered with Expo SDK 58; see `PROGRESS.md` for check results and deviations (react-dom peer, test-renderer, splash deferred).

Tasks:

1. `create-expo-app` with the TypeScript template; strip demo screens.
2. Add Expo Router, folder layout from the architecture doc.
3. Configure strict TypeScript, ESLint, Prettier, and path aliases (`@core`, `@ui`, `@state`).
4. Configure `jest` (node env) for `src/core` and `jest-expo` for components.
5. Add folder-boundary lint rules.
6. Set app identity: name, slug, Android package id, icon and splash placeholders.
7. Add a CI workflow: typecheck, lint, test (retained but disabled as of ADR-014).
8. First commit on `main`; `develop` branch created.

Acceptance: `npm test`, `npm run lint`, `npx tsc --noEmit` pass; app opens to an empty home screen on an Android device or emulator. Local validation is the gate; CI is not.

**Verified:** typecheck, lint, tests, Android bundle and 20/20 `expo-doctor` checks pass locally; the same commands pass after a clean `npm ci`. Device check **passed** on 2026-12-07 (Expo Go on an Android phone, placeholder home screen rendered). GitHub Actions was never able to run (account billing lock); the workflow was intentionally disabled on 2026-12-08, so remote CI is no longer an acceptance item.

## M2 - Rules approval

**Status: complete (2026-12-07).** Rules v1.0.0 approved; `DEFAULT_RULES` frozen in `src/core/rules.ts`.

Tasks:

1. Run the questionnaire in `GAME_RULES.md` with the user.
2. Record answers with a source; resolve contradictions.
3. Draft `DEFAULT_RULES` to match.
4. Get explicit sign-off on the document.
5. Add the rules version number to the app config and RuleSet.

Acceptance: `GAME_RULES.md` marked `APPROVED`, checklist complete. **This is the gate for all gameplay code.**

Delivered: 21 approved rules, 16 logged decisions, 7 resolved cross-rule interactions, typed `RuleSet` v1.0.0, ADR-012 and ADR-013, rules version in `app.json`. Checks: typecheck, lint and 14 tests pass; `expo-doctor` 20/20. Remote CI is not part of acceptance (ADR-014).

## M3 - Core engine

**Status: in progress. M3.1 (types, board, coordinates, initial state), M3.2 (man steps, single captures, compulsory filter) and M3.3 (capture chains, promotion timing) complete 2026-12-08; M3.4 next, awaiting approval.**

Order matters; each step is testable on its own.

1. Board representation, indexing, square notation, serialisation round-trip.
2. Man movement; single captures; capture filtering by the approved obligation rule.
3. Multi-capture chains; promotion; mid-capture promotion if approved.
4. King movement and capture per the approved variant.
5. Move validation and apply-move, with typed errors.
6. Game status: win, loss, draw per approved conditions.
7. Scenario fixtures: promotion trap, forced capture, longest-capture choice, draw countdown.
8. Perft-style move-count tests against hand-verified positions.

Acceptance: ≥ 90 % branch coverage in `src/core`; all fixtures pass; no React Native import anywhere in `src/core`; review by the architect.

## M4 — Playable offline two-player

1. Board and piece rendering with responsive sizing.
2. Selection, legal-move dots, capture highlighting.
3. Turn indicator and captured-piece count.
4. Move animation, restart, and game-over dialog.
5. Landscape and small-screen layout check.
6. Manual test script executed on a physical device.

Acceptance: a complete game can be played start to finish on Android without a crash; illegal moves are impossible through the UI.

## M5 — Polish and persistence

Sound effects, theme selection, haptics, undo (if approved in Q21), save/resume of an in-progress game, settings screen, in-app rules screen matching the approved document.

## M6 — Android beta and release

EAS build profile, internal testing track, Play Store assets, privacy policy (no data collected), store listing, release checklist, rollback plan.

## M7 — Post-v1

AI opponent (minimax over the existing engine), online multiplayer (requires a backend and a separate architecture decision), iOS release.

## Working agreements

- Branch per milestone or feature; merge to `develop`, release from `main`.
- Every task ends with a test or a manual check.
- Anything that changes a rule needs a `GAME_RULES.md` update first.
