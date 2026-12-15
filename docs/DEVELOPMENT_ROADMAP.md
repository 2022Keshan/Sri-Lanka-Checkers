# Development Roadmap

Status: in progress
Current milestone: **M10 Android preparation, awaiting standalone acceptance.**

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
| M4 | Visual board and interface | Wooden identity, production board and pieces | M3 |
| M5 | Fully playable offline game | Two-player hot-seat, rules, undo, endings | M4 |
| M6 | Local saves and settings | Resume, names, mode selection | M5-R1 |
| M7 | Player vs Computer | Accepted and published at fb58525 | M6 |
| M8 | Gameplay assistance and polish | Offline hints, movement, tactile feedback and accessible preferences, published at 11b6cc1 | M7-R1 |
| M9 | Offline history and statistics | 200 completed matches, active time, read-only replay and confirmed deletion | M8 |
| M10 | Android preparation | Offline feature freeze, build profiles and release gates | M9 provisionally accepted |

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

## M4 — Visual board and interface

**Status: complete through M4.3 (2026-12-14).** M4.1, M4.1-R1 and M4.1-R2 built
and device-approved the wooden identity; M4.2 closed the production board; M4.3
completed the production pieces.

Delivered:

1. Design tokens, wooden palette, procedural textures and the original emblem.
2. Responsive 12 × 12 production board with any engine position and square taps.
3. Ivory and Ebony wooden men and crowned kings, plus a shared piece geometry.
4. Player panels, header, controls and responsive layout foundations.

M4.4 to M4.7 (live panels, gameplay interaction, refinement and device
verification) were consolidated into M5 by user direction on 2026-12-14, so the
remaining functionality shipped as one playable milestone instead of static UI
steps.

Acceptance: passed. The wooden identity is frozen; see `PROGRESS.md`.

## M5 — Fully playable offline two-player game

**M5 and M5-R1 accepted on 2026-12-15.**

Scope consolidated from M4.4–M4.7:

1. Pure gameplay session over the engine: selection, legal destinations,
   compulsory capture, progressive capture chains, last move and feedback.
2. Ordinary movement, backward captures, branching chains, flying kings and
   promotion through the existing engine only.
3. Live player panels, turn indicators, highlighting and end-of-match result.
4. New Game, Undo, Restart confirmation, Rules, Menu confirmation and the
   in-app rules reference.
5. Removal of the development-only gameplay UI and a larger share of screen
   space for the board.

Acceptance: the user can start a match, play both sides to a win or draw, undo,
restart and open the rules on the same Android phone without a connection; see
`docs/M5_OFFLINE_GAMEPLAY_ACCEPTANCE_REPORT.md`.

## M6 local saves, settings and mode selection

See the [M6 acceptance report](M6_PERSISTENCE_AND_SETTINGS_ACCEPTANCE_REPORT.md). M5-R1 supplied the approved sound and visual identity. Landscape, theme switching and haptics remain deferred.

## M8 Gameplay assistance and polish

See the [M8 acceptance checklist and validation](M8_GAMEPLAY_POLISH_ACCEPTANCE_REPORT.md). Published at 11b6cc1. Physical verification remains unconfirmed.

## M9 Offline history and statistics

See the [M9 acceptance report](M9_HISTORY_STATISTICS_ACCEPTANCE_REPORT.md). Provisionally accepted for M10. Device review is pending.

## M10 Android preparation

See [readiness report](M10_RELEASE_READINESS_REPORT.md). The initial public release remains blocked on owner decisions, signed builds and device acceptance. No further milestone has started.

## M7 Player vs Computer

See the [M7-R1 tests and benchmarks](M7_R1_AI_ACCEPTANCE_REPORT.md) and the original [M7 acceptance report](M7_PLAYER_VS_COMPUTER_ACCEPTANCE_REPORT.md). Local Multiplayer remains available. Online play remains disabled. Further work awaits approval.

## Working agreements

- Branch per milestone or feature; merge to `develop`, release from `main`.
- Every task ends with a test or a manual check.
- Anything that changes a rule needs a `GAME_RULES.md` update first.
