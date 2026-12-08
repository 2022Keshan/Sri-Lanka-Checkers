# Technical Decisions

Architecture decision records. Format: context, decision, consequences, status. A decision is changed by adding a new ADR that supersedes it, not by editing history.

| ID | Decision | Status |
|---|---|---|
| ADR-001 | React Native with Expo managed workflow | Accepted |
| ADR-002 | TypeScript in strict mode | Accepted |
| ADR-003 | Pure, UI-free game engine | Accepted |
| ADR-004 | Rules expressed as a single `RuleSet` object | Accepted |
| ADR-005 | Zustand for session state | Accepted |
| ADR-006 | Jest for tests; node environment for the engine | Accepted |
| ADR-007 | Git branching: `main` + `develop` + feature branches | Accepted |
| ADR-008 | No gameplay code before rules approval | Accepted |
| ADR-009 | No backend in v1 | Accepted |
| ADR-010 | Tap-to-select interaction for v1 | Accepted |
| ADR-011 | Expo SDK 58 toolchain and test stack | Accepted |

---

## ADR-001 — React Native with Expo (managed workflow)

**Context.** One codebase is wanted for Android first and iOS later. A board game needs no native modules.

**Decision.** Use React Native with Expo, managed workflow, built with EAS Build.

**Consequences.** Fast iteration with Expo Go; OTA updates available later; constrained if an exotic native feature is ever needed (EAS dev builds or prebuild remain an escape hatch). Nothing in the design depends on Expo beyond routing and build tooling.

---

## ADR-002 — TypeScript, strict

**Context.** Rule logic is state-heavy and easy to get subtly wrong.

**Decision.** TypeScript with `strict: true`, `noUncheckedIndexedAccess`, and no `any` in committed code. Board cells are typed rather than plain numbers in the public API.

**Consequences.** Slightly more ceremony; far fewer shape bugs.

---

## ADR-003 — Pure game engine, isolated from UI

**Context.** Rules may change, and the engine must be testable and reusable for a future AI or online mode.

**Decision.** All game logic lives in `src/core` as pure functions over immutable state. It imports nothing from React, React Native, state, or UI. Dependencies point one way: app → state → ui → core.

**Consequences.** Engine tests are millisecond-fast and need no emulator. The UI cannot "cheat" by mutating the board. Enforced with lint rules and a review gate.

---

## ADR-004 — Rules as one `RuleSet` object

**Context.** The Sri Lankan variant is unconfirmed and varies locally. Hard-coded rules would force a rewrite.

**Decision.** Every configurable rule is a field on a typed `RuleSet`. The engine reads it and contains no rule constants of its own. Approved values live in `DEFAULT_RULES`.

**Consequences.** Variants can be switched and tested. Risk: too many flags make logic convoluted — mitigated by keeping the flag count to those listed in `GAME_RULES.md` and testing each combination that is actually offered.

---

## ADR-005 — Zustand for session state

**Context.** One active game, simple cross-screen state, no server.

**Decision.** Use Zustand with selector-based subscriptions for the game session. No Redux, no Context cascade for game data.

**Consequences.** Minimal boilerplate, easy tests of store actions. Persistence is an injected adapter so tests stay in memory.

---

## ADR-006 — Jest; node environment for engine tests

**Context.** Engine tests must prove there is no React Native dependency.

**Decision.** `src/core` tests run under the plain node Jest environment; component tests use `jest-expo` and React Native Testing Library.

**Consequences.** A stray React Native import in the engine breaks its test run immediately. Two Jest projects to configure.

---

## ADR-007 — Git branching

**Context.** Solo-to-small team, milestones as the unit of review.

**Decision.** `main` is always releasable. `develop` integrates completed work. Feature branches are short-lived and named by milestone/task. Commits are small and descriptive.

**Consequences.** Clear review points at each milestone.

---

## ADR-008 — No gameplay code before rules approval

**Context.** The project rule is explicit: never assume traditional Sri Lankan rules.

**Decision.** Milestone M3 cannot begin until `GAME_RULES.md` is approved. `DEFAULT_RULES` is provisional and the release config carries a rules version.

**Consequences.** Some waiting on the rules owner. Prevents a costly engine rewrite.

---

## ADR-009 — No backend in v1

**Context.** v1 is offline two-player.

**Decision.** No server, accounts, or cloud storage. Local storage only.

**Consequences.** Smallest possible release surface and privacy footprint. Online play becomes a separate ADR.

---

## ADR-010 — Tap-to-select for v1

**Context.** Drag-and-drop is nicer but costs time and has accessibility pitfalls on small screens.

**Decision.** Tap a piece, then tap a destination square. Legal destinations are shown as dots, captures highlighted. Drag support may follow in M5.

**Consequences.** Simpler, more accessible, works on any screen size. Slightly less tactile.

---

## ADR-011 — Expo SDK 58 toolchain and test stack

**Context.** M1 needed exact, compatible versions before installing. Expo's own engine range, peer dependencies and test tooling had to agree.

**Decision.** Pin the stack below, verified against the npm registry and `expo-doctor` on 2026-12-05.

| Package | Version | Note |
|---|---|---|
| expo | 58.1.1 | SDK 58; engine range allows Node `^24.3.0`, so Node 24.14 needs no downgrade |
| react / react-native | 19.3.0 / 0.88.1 | Expo SDK 58 pair |
| expo-router | 58.0.34 | File-based routing; entry `expo-router/entry` |
| react-dom | 19.3.0 | Required by Expo Router's web-only Radix peers; installed to keep npm resolution honest |
| jest / jest-expo | 30.5.2 / 58.0.16 | Two projects: node for core, RN preset for UI |
| @testing-library/react-native | 14.1.1 | `render()` is async in v14; tests must `await` it |
| test-renderer | 1.3.2 | RNTL 14 peer; replaces deprecated React Test Renderer |
| typescript | 6.0.3 | `baseUrl` is deprecated; path targets use `./` instead |
| eslint | 9.39.5 | Flat config via `eslint-config-expo/flat`; ESLint 10 not adopted yet |

**Consequences.** No Node downgrade needed. `src/core` tests run under plain Node with a Babel TS transform and cannot resolve React Native, so the isolation rule is real rather than convention. Branded splash assets wait for `expo-splash-screen` in M5 because SDK 58 removed the top-level `splash` key. ESLint 9 is EOL upstream; revisit when the Expo preset supports ESLint 10.

---

## ADR-012 — Board size 12×12 and variant identity

**Context.** M0/M1 documented the game as 10×10. After the M1 device check (2026-12-07) the user confirmed the authentic board is **12×12 with 30 pieces per player on five rows**, and asked for traditional Sri Lankan Dam rather than a generic checkers app. No board, engine or rules code exists yet, so the change is documentation and placeholder text only.

**Decision.**

1. The board is 12×12 (144 squares, 72 playable). Each player has 30 pieces on their first five rows; two middle rows start empty.
2. This supersedes every 10×10 statement in `README.md`, `docs/PROJECT_ARCHITECTURE.md`, `docs/DEVELOPMENT_ROADMAP.md` and the M0 configuration. Historical M0/M1 plans keep their original text as a record.
3. The variant identity was resolved in M2 (ADR-013). Documented Dām (Parker 1909) lets men move backwards and does not require the longest capture; the user's spec is forward-only. Until that decision the app makes no historical-authenticity claim; see ADR-013.
4. `DEFAULT_RULES.boardSize` will be 12, and the release-config gate checks it.

**Consequences.** No engine rewrite, because none was written. 12×12 raises the playable-square count to 72 and lengthens the longest diagonal to 12, which matters for flying-King move generation in M3 and for board layout in M4 (must fit a phone screen at 12 columns). The 10×10 references in current documents must be swept in M2.


## ADR-013 — Approved rule set v1.0.0

**Context.** The user answered the 16-question questionnaire on 2026-12-07. The answers fix the game's identity and every rule that affects move generation, promotion, endings and interaction. M3 cannot start without a frozen, versioned rule set.

**Decision.**

1. `docs/GAME_RULES.md` version `1.0.0` is approved and is the single source of truth.
2. `src/core/rules.ts` holds the typed `RuleSet` and the frozen `DEFAULT_RULES` object, with `RULE_SET_VERSION = '1.0.0'`. It contains configuration only, no logic.
3. The game is a **modern family variant** of Sri Lankan Dām: 12×12, 30 pieces, forward-only men that capture in both directions, compulsory capture with free choice of sequence, no mid-chain promotion, flying Kings that may turn after every jump, loss on no pieces or no moves, draw after 25 quiet moves per side or on King versus King.
4. Deliberate departures from Parker's 1909 rules are documented in `GAME_RULES.md` sections 1 and 4, and must be stated in the app's rules screen and store listing. The app must not claim historical reproduction.
5. There is one rule set per build. The configuration object exists to keep rules in one place and to allow a future second `RuleSet`, not to ship variant selection in v1.

**Consequences.** The engine must read rules from the object it is given, never from literals, so a later `RuleSet` can be added without touching algorithms. Any rule change requires a version bump plus a `GAME_RULES.md` update in the same commit. `app.json` carries `extra.rulesVersion` and `extra.boardSize` so release builds can be gated on the approved rule set.

## ADR-014 — Local-first validation; GitHub Actions disabled

**Context.** GitHub Actions cannot start jobs because the account is locked for billing. Fixing it is unnecessary for a project whose build, tests and device run all happen on one Windows machine. A remote check that never executes is worse than an honest local one: it creates failed runs on every push and a false sense of coverage.

**Decision.**

1. Validation is local and mandatory, in this order: `npm ci`, `npm run typecheck`, `npm run lint`, `npm test -- --ci`, `npx expo-doctor`; add `npx expo export --platform android` when dependencies, config, routing or UI change. Device checks in Expo Go remain required for UI milestones.
2. `.github/workflows/ci.yml` is retained unchanged but **disabled** in the repository (`state: disabled_manually`). No run starts on push.
3. GitHub is used only for version control and remote storage. No paid CI or build service is adopted, and the billing issue is deliberately not pursued.
4. Milestone acceptance no longer includes "CI green". A milestone is accepted on recorded local results plus, for UI work, a real device check.
5. Branching is unchanged: `develop` for work, `main` for approved milestones.

**Consequences.** The workflow file can be re-enabled later if the account and policy change, but nothing depends on it. `docs/LOCAL_VALIDATION.md` is the procedure of record. The cost of a mistake shifts from a remote run to the developer's discipline, so results are recorded per milestone and results are never carried forward. GitHub still shows historical failed runs; they are not acceptance evidence.

## Open decisions

| Topic | Needed by |
|---|---|
| Board colour theme and piece style | M4 |
| Sound library | M5 |
| Whether iOS ships at v1.0 | M1 |

Resolved in M2: optional rule variants (no, single rule set), undo policy (unlimited, one move at a time), draw rules, and the variant identity.
