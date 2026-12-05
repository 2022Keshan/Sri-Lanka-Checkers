# M1 — Technical Scaffold: Implementation Plan

Status: **implemented** — see the result section below
Prepared: after M0 sign-off

## Implementation result (2026-12-05)

All steps executed. Deviations and actual check output are recorded in `docs/PROGRESS.md`. Summary:

- Expo SDK 58.1.1, React 19.3.0, React Native 0.88.1, TypeScript 6.0.3.
- `react-dom` 19.3.0 added: Expo Router's web-only Radix peers require it for npm resolution.
- `test-renderer` 1.3.2 used instead of the deprecated React Test Renderer (RNTL 14 peer).
- Zustand not installed, per the approved adjustment; it arrives in M4.
- Splash config removed from `app.json`: SDK 58 moved it to the `expo-splash-screen` plugin, deferred to M5.
- Typecheck, lint, tests (4/4), Android export bundle and 20/20 `expo-doctor` checks pass locally.
- Device smoke test and remote CI run remain open.

## 1. Environment audit (executed, read-only)

| Item | Result | Impact |
|---|---|---|
| OS | Windows 10, build 19045 | Supported by Expo tooling |
| Node.js | v24.14.0 | Above the minimum; Expo may print an "untested Node version" warning. Verify during scaffold; fall back to Node 22 LTS only if tooling breaks |
| npm | 11.9.0 | Fine |
| npx | 11.9.0 | Fine |
| Git | 2.53.0.windows.1 | Fine |
| Git identity | `2022Keshan` / `keshanabeywickrama1@gmail.com` | Fine, commits will use it |
| Java (JDK) | **Not installed** | Local Gradle builds impossible |
| Android SDK / `adb` | **Not present**, `ANDROID_HOME` unset | No emulator, no local device builds |
| Free disk (C:) | 313 GB | Fine |
| npm global prefix | Directory missing (`%APPDATA%\npm`) | Harmless; created on demand |

### Consequence: how we test M1

With no JDK or Android SDK on this machine, M1 verification is:

1. **Typecheck, lint, and unit tests** — fully local, no Android needed.
2. **Metro bundler start** — `npx expo start` must serve the bundle without errors; checked locally.
3. **On-device smoke test** — requires the user's Android phone with Expo Go on the same network, or an emulator installed later. This is the one M1 acceptance item I cannot complete alone.

Options for the device step, to decide now:

- **A — Expo Go on the user's phone (recommended).** No installs here. Scan the QR code, confirm the home screen renders.
- **B — Android Studio + emulator.** ~8 GB download and a JDK; gives a repeatable local test loop.
- **C — EAS Build cloud.** Needs an Expo account; produces an APK without local Android tooling.

I recommend **A now, B before M4** (a board game needs frequent visual checks), C for release builds.

## 2. Scaffold plan

### Step 1 — Project creation

- Create with the official Expo TypeScript template, resetting the starter demo.
- Keep the repository root as the app root (`package.json` at the top level).
- Record the resolved Expo SDK and React Native versions in a new ADR-011.

**Verification:** dev server starts, TypeScript compiles.

### Step 2 — Folder structure

```
app/                      Expo Router routes
  _layout.tsx             Root stack + safe-area provider
  (tabs)/ or index.tsx    Home placeholder
src/core/README.md        Engine placeholder — no logic yet
src/state/README.md       Store placeholder
src/ui/README.md          Components placeholder
src/theme/                Colours, spacing, typography tokens
assets/                   Icons, splash
.github/workflows/ci.yml
docs/
```

Each `src` folder starts with a README stating its boundary rule, and `.gitkeep` where needed. No placeholder game logic — not even a `RuleSet` — is added; that waits for M2/M3.

### Step 3 — Strict TypeScript

`tsconfig.json`: `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `exactOptionalPropertyTypes`, `noFallthroughCasesInSwitch`; path aliases `@core/*`, `@ui/*`, `@state/*`, `@theme/*`; `include` limited to source.

**Verification:** `npx tsc --noEmit` clean, and a deliberate type error is confirmed to fail.

### Step 4 — ESLint, Prettier, boundary rules

- `eslint-config-expo` as the base, Prettier integrated via `eslint-config-prettier`.
- `no-restricted-imports` zone rules: `src/core` may not import from `src/ui`, `src/state`, `app/`, or `react-native`/`react`.
- Prettier config: single quotes, trailing commas, 100-column width, LF endings.
- `.editorconfig`.

**Verification:** `npm run lint` clean; a deliberate boundary violation is confirmed to fail.

### Step 5 — Tests

- Two Jest projects: `core` in the node environment, `ui` via `jest-expo`.
- `@testing-library/react-native` for the home screen smoke test.
- Coverage thresholds start at 0 % for M1, raised at each milestone (M3 target ≥ 90 % in core).

**Verification:** `npm test` runs both projects and the placeholder test passes.

### Step 6 — App identity and config

`app.json` / `app.config.ts`: name "Sri Lanka Checkers", slug `sri-lanka-checkers`, Android package `lk.slcheckers.app`, version `0.1.0`, portrait orientation locked, dark UI style, placeholder icon and splash, `newArchEnabled` per template default. A `rulesVersion` field is reserved for M2.

Note: package id is my proposal — change it now if a different domain is preferred, since changing it later breaks Play Store continuity.

### Step 7 — Placeholder home screen

A single screen: app name, "10×10 · offline two-player" subtitle, and a disabled "New Game" button labelled "Rules pending". No navigation into a board, no board component. Uses only `View`, `Text`, `Pressable`, `StyleSheet`, plus theme tokens.

### Step 8 — CI

`.github/workflows/ci.yml`: on push and pull request — install with `npm ci`, then typecheck, lint, and test. Node version pinned in the workflow. pnpm/yarn not used.

**Verification:** must pass locally with the same commands; remote run needs a GitHub remote, which does not exist yet. I will report the local result and leave the remote as a follow-up once a remote is provided.

### Step 9 — Git milestone commit

Branch `develop` from `main`; M1 work committed there; `main` fast-forwarded after acceptance. Update `docs/PROGRESS.md` with actual command output. Update `README.md` with real run instructions.

## 3. Required dependencies

### Runtime (7 packages + template peers)

| Package | Why | Needed by |
|---|---|---|
| `expo` | Platform runtime, CLI | M1 |
| `react`, `react-native` | UI | M1 |
| `expo-router` | File-based routing | M1 |
| `expo-status-bar` | Status bar | M1 |
| `expo-constants`, `expo-linking` | Router peers | M1 |
| `react-native-safe-area-context`, `react-native-screens` | Router peers, layout | M1 |
| `zustand` | Session store | installed M1, used M4 |

Deliberately **not** installed now: AsyncStorage (M5), SVG (not needed — the board uses plain views), Reanimated/Gesture Handler (only if drag-and-drop is approved in M5), sound/haptics libraries (M5), any navigation library beyond Expo Router.

### Development

| Package | Why |
|---|---|
| `typescript`, `@types/react` | Strict typing |
| `eslint`, `eslint-config-expo`, `eslint-config-prettier` | Lint + formatting compatibility |
| `prettier`, `.editorconfig` | Formatting |
| `jest`, `jest-expo`, `@types/jest` | Tests |
| `@testing-library/react-native`, `react-test-renderer` | Component tests |

No testing helpers, state libraries, UI kits, or animation packages beyond the above.

## 4. Risks for M1

| Risk | Handling |
|---|---|
| Node 24 outside Expo's tested range | Try first; fall back to Node 22 LTS if Metro or the CLI misbehaves |
| No Android device available for the smoke test | Use Expo Go on the user's phone; otherwise M1 stays "code-complete, device-unverified" |
| GitHub Actions cannot run without a remote | Validate commands locally, report honestly |
| Package id chosen wrongly | Confirm before the first build |

## 5. Definition of done

- [ ] Expo + TypeScript app scaffolded to the approved structure
- [ ] Strict TS, lint, Prettier, boundary rules active
- [ ] Jest runs engine (node) and component projects
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm test` all pass — actual output reported
- [ ] Placeholder home screen renders in Expo Go (or explicitly marked unverified)
- [ ] CI workflow committed, local equivalent green
- [ ] `docs/PROGRESS.md` and `README.md` updated with real results
- [ ] M1 committed on `develop`, merged to `main` after review
- [ ] No gameplay, no rules, no backend
