# M2 Implementation Plan — Rules Approval

Status: **Complete (2026-12-07)** — rules v1.0.0 approved, `DEFAULT_RULES` frozen
Owner: Project Architect
Started: 2026-12-07
Completed: 2026-12-07
Depends on: M1 (scaffold accepted, device verified 2026-12-07)
Unblocks: M3 (core engine; not started)

## 1. Objective

Turn every assumption about Sri Lankan Dam into an approved, versioned rule set, so the engine in M3 is written once against `RuleSet v1` instead of being rewritten after play-testing.

M2 delivers documents, not code. The only application change permitted is aligning the placeholder home-screen text with the confirmed board size (12×12) and the rules version once approved.

## 2. Preconditions

| Item | State |
|---|---|
| M1 scaffold | Complete, checks pass locally |
| M1 device check (Expo Go on Android) | **Verified by the user, 2026-12-07** |
| M1 remote CI | Blocked by a GitHub account billing lock (not code) |
| Architecture approved (M0) | Yes, with the layered `app → state → ui → core` design |
| Board size decision | **Changed by the user: 12×12, 30 pieces** — supersedes the 10×10 M0 configuration |

## 3. Scope

### In scope

1. The 16-question rules questionnaire in `GAME_RULES.md`, section 3.
2. Recording each answer with a source and date.
3. Resolving contradictions between confirmed requirements and documented variants.
4. Drafting `DEFAULT_RULES` (types and values only; no logic) once answers exist.
5. Rules version constant and display.
6. Updating the 10×10 references in project documents to 12×12.
7. An ADR recording the board-size change and the variant identity.

### Out of scope

- Any move generation, capture, promotion or win detection (M3).
- Board rendering, piece art, animation (M4).
- Zustand, persistence, sound, AI, online play.
- Backend services or analytics.
- Workarounds for the GitHub billing lock.

## 4. Work breakdown

| ID | Task | Output | Gate |
|---|---|---|---|
| W1 | Issue the questionnaire (Q1–Q16) | Chat message + `GAME_RULES.md` §3 | — |
| W2 | Collect answers | Decision log rows | User replies |
| W3 | Resolve conflicts and gaps | Updated §1, §3, §5 | No open question |
| W4 | Draft `RuleSet` types and `DEFAULT_RULES` values | `src/core/rules.ts` (types/constants only, no logic) | Answers frozen |
| W5 | Record the variant identity and 12×12 change | `TECHNICAL_DECISIONS.md` ADR-012; README/roadmap text | W3 |
| W6 | Rules version in app config and UI | `app.json` extra + footer | W4 |
| W7 | Sign-off | Status `APPROVED`, version `1.0` | User approval |
| W8 | M2 completion report | `PROGRESS.md` section | W7 |

W4 touches `src/core`, so it is deliberately last and small: discriminated types for a `RuleSet`, a frozen default object, and a schema-version field. No functions.

## 5. Questionnaire design

Grouped by engine impact so a single answer unlocks the most work:

| Group | Questions | Engine area |
|---|---|---|
| Identity | Q1 | Everything; may invalidate Q2–Q9 |
| Capture law | Q2, Q3, Q4, Q5, Q8 | `moves/captures.ts`, legal-move filter |
| Promotion and Kings | Q6, Q7, Q9 | `moves/kings.ts`, `apply.ts` |
| Endings | Q10, Q11 | `status.ts` |
| Presentation and conveniences | Q12, Q13, Q14, Q15, Q16 | `state/`, `ui/` |

Each question is phrased with options and one recommendation, so answers can be "accept the recommendation for all" with exceptions listed.

## 6. Documentation changes

| File | Change |
|---|---|
| `docs/GAME_RULES.md` | Rewritten for 12×12; confirmed rules, open decisions, provisional section, sources |
| `docs/M2_IMPLEMENTATION_PLAN.md` | This file |
| `docs/TECHNICAL_DECISIONS.md` | ADR-012: board size 12×12 and variant identity supersede the 10×10 M0 configuration |
| `docs/DEVELOPMENT_ROADMAP.md` | M1 device check marked verified; M2 status |
| `docs/PROGRESS.md` | Device verification result; M2 progress |
| `README.md` | Board size, smoke-test expectation |
| `src/ui/screens/HomeScreen.tsx` + test | Subtitle 12×12 (string only) |

## 7. Acceptance criteria

- [x] All 16 questions answered or explicitly deferred with a default recorded as provisional
- [x] `GAME_RULES.md` status `APPROVED`, version incremented
- [x] Every approved rule cites the user and a date
- [x] `DEFAULT_RULES` matches the approved rules exactly, and a test asserts the constants
- [x] No 10×10 reference remains in current documents (historical M0/M1 plans may keep theirs as records)
- [x] Typecheck, lint and tests still pass
- [x] M2 completion report written with actual command output

## 8. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Rule answers arrive gradually and drift from the spec | Engine churn | Freeze all answers before W4; version bump on any later change |
| "Authentic" claim vs actual rules | Store listing or rules screen overstates the game | Record the variant identity honestly in the rules screen and store copy |
| 12×12 changes touch earlier documents | Inconsistency | ADR-012 plus a documentation sweep in this milestone |
| Draw rules need position history | Extra state in M3 | Decide now; keep history in `state/`, not `core` |
| GitHub billing lock persists | No remote CI evidence | Local checks remain the gate; report honestly |

## 9. Release gate

Unchanged in principle, updated in number: the app must not ship with unapproved rules, and `DEFAULT_RULES.boardSize` must be 12 in any release build after M2.

## 10. Outcome

| Item | Result |
|---|---|
| Identity | Modern family variant of Sri Lankan Dām; deliberate departures from Parker documented |
| Rules | 21 approved rules, 16 logged decisions, 7 cross-rule interactions resolved |
| Code | `src/core/rules.ts`: typed `RuleSet`, frozen `DEFAULT_RULES`, version `1.0.0`, no logic |
| Config | `app.json` `extra.rulesVersion = 1.0.0`, `extra.boardSize = 12` |
| Checks | Typecheck pass, lint 0 problems, 3 suites / 14 tests pass, `expo-doctor` 20/20 |
| Outstanding | None. Remote CI is not part of acceptance; the workflow is disabled (ADR-014) |
| Next | M3 core engine, only after the user's go-ahead |
