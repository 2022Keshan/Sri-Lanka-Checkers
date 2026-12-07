# Development Progress Report

Updated: 2026-12-07 — M2 rules questionnaire issued

## Status

| Item | State |
|---|---|
| Overall phase | Rules approval (M2) |
| Current milestone | M2 — Rules approval: **in progress**, questionnaire awaited |
| Next milestone | M3 — Core engine (blocked until rules are signed off) |
| Blocking item | Answers to Q1–Q16 in `GAME_RULES.md` |
| Gameplay code | None, by design |
| App scaffold | Expo SDK 58, React Native 0.88.1, TypeScript 6 |
| Android device check | **Passed, 2026-12-07** — Expo Go on the user's Android phone |
| Board size | **12×12, 30 pieces** (user decision, supersedes the 10×10 M0 config) |
| Git | `main` and remote synced; M1 committed |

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
| Rules unresolved | Open - Q1-Q16 awaiting answers; gates M3 |
| No emulator on this machine | Open - device checks run through Expo Go on the user's phone; emulator recommended before M4 |
| GitHub Actions blocked | **Open** - the run was not started: account locked due to a billing issue. The same commands pass locally from a clean `npm ci`. Unblock in GitHub billing settings to get remote CI. |
| Android package id `lk.slcheckers.app` | Provisional until the first build |

## Next actions

1. User answers Q1-Q16 in `GAME_RULES.md`.
2. Freeze answers, draft `DEFAULT_RULES` values and ADR-012.
3. Approve `GAME_RULES.md` and produce the M2 completion report.
4. Start M3 engine work once M2 is signed off.
5. Re-run CI after the GitHub billing lock clears.

## M2 progress

| Date | Event |
|---|---|
| 2026-12-07 | Device verification accepted; board size changed to 12x12 with 30 pieces |
| 2026-12-07 | `GAME_RULES.md` rewritten: confirmed rules, 16 open decisions, sources |
| 2026-12-07 | `M2_IMPLEMENTATION_PLAN.md` created; questionnaire issued |
| - | Answers, sign-off, `DEFAULT_RULES` still pending |
