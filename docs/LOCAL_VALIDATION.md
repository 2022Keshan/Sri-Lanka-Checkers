# Local Validation

Status: **mandatory procedure** — adopted 2026-12-08
Supersedes: GitHub Actions as the acceptance gate

## Why

GitHub Actions on this account is locked by a billing issue and is not worth fixing for a two-person project. CI is also not needed to prove a local Expo build works. GitHub now stores code and history only; every check runs on the developer's Windows machine, where the app actually runs.

The workflow file `.github/workflows/ci.yml` is **kept** as a reference and is **disabled** in the repository settings, so pushes do not create failed runs.

## The sequence

Run from the project root, in this order, for every milestone:

```bash
npm ci
npm run typecheck
npm run lint
npm test -- --ci
npx expo-doctor
```

When the milestone changes dependencies, app config, routing or UI, also run:

```bash
npx expo export --platform android
```

A device check through Expo Go is required for UI milestones, and cannot be replaced by the export.

### What each step proves

| Step | Proves | Typical failure |
|---|---|---|
| `npm ci` | The lockfile installs cleanly from scratch; no hidden local state | Lockfile out of sync with `package.json` |
| `npm run typecheck` | Strict TypeScript, zero errors | Type drift, missing props, bad aliases |
| `npm run lint` | Style plus layer boundaries (`src/core` cannot import UI) | Boundary import, unused symbol |
| `npm test -- --ci` | Engine units, rule-set constants and UI render tests | Logic or assertion failure |
| `npx expo-doctor` | Expo config and dependency compatibility | Version mismatch, bad `app.json` field |
| `npx expo export --platform android` | The Android bundle builds end to end | Import that only fails at bundle time |
| Expo Go on a phone | The screen really renders and responds | Runtime error not caught by tests |

## Recording results

Every milestone report states the actual outcome per command, including failures and their cause. A result is only "pass" if the command was executed in that milestone. Do not copy earlier results forward.

```markdown
| Check | Result |
|---|---|
| npm ci | Pass |
| npm run typecheck | Pass, 0 errors |
| npm run lint | Pass, 0 problems |
| npm test -- --ci | 3 suites, 14 tests pass |
| npx expo-doctor | 20/20 |
| expo export (android) | Success |
```

## Git

Unchanged:

- `develop` for development; `main` for approved milestones.
- Commits are the version history; push and pull keep the remote in sync.
- A milestone merges into `main` only after the local sequence passes.

## GitHub Actions policy

- The workflow file is retained for reference and possible future use.
- It is disabled with `state: disabled_manually` through the Actions API; no run starts on push.
- Do not add another CI provider, paid or otherwise, without an explicit decision.
- The repo's Actions tab will show old failed runs. They are historical; ignore them.

## Cost

| Item | Cost |
|---|---|
| GitHub repository hosting | Free (public repository) |
| GitHub Actions | $0 — no runs executed |
| Expo development (`expo start`, `expo export`) | Free |
| Android export and local tests | Free; uses only local CPU |
| Play Store publishing (M6, later) | Paid one-off registration; needs explicit approval before M6 |

## Changing this procedure

Update this file, `docs/TECHNICAL_DECISIONS.md` (ADR-014) and the milestone templates together. A check removed from this list needs a reason, not just convenience.
