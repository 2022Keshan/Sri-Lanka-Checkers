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

## Open decisions

| Topic | Needed by |
|---|---|
| Whether the app ships with optional rule variants | M2 |
| Board colour theme and piece style | M4 |
| Sound library | M5 |
| Undo policy in hot-seat play | M2 (Q21) |
| Whether iOS ships at v1.0 | M1 |
