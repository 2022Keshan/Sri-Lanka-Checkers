# Sri Lanka Checkers

A mobile implementation of **traditional Sri Lankan checkers** on a **10×10 board**, built with React Native and Expo in TypeScript.

| | |
|---|---|
| Project | Sri Lanka Checkers |
| Board | 10 × 10 |
| Variant | Traditional Sri Lankan checkers — **rules not yet confirmed** |
| First platform | Android |
| Stack | React Native + Expo + TypeScript |
| First game mode | Offline two-player (hot-seat) |
| Status | **Architecture phase.** No gameplay code yet. |

## Important: the rules are not defined yet

The Sri Lankan variant is played differently in different regions and families. The exact rule set — piece count, movement of men and kings, capture obligations, promotion timing, draw conditions — has **not** been confirmed.

Per project rules, no rules are assumed. See [docs/GAME_RULES.md](docs/GAME_RULES.md) for open questions and the sign-off checklist. Gameplay work is blocked until that document is approved.

## Documentation

| Document | Purpose |
|---|---|
| [docs/PROJECT_ARCHITECTURE.md](docs/PROJECT_ARCHITECTURE.md) | Layers, modules, data flow, folder layout |
| [docs/GAME_RULES.md](docs/GAME_RULES.md) | Rule decisions, unknowns, sign-off checklist |
| [docs/DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md) | Milestones, tasks, acceptance criteria |
| [docs/TECHNICAL_DECISIONS.md](docs/TECHNICAL_DECISIONS.md) | Architecture decision records (ADRs) |
| [docs/PROGRESS.md](docs/PROGRESS.md) | Current status and progress report |

## Repository layout (target)

```
app/                 Expo Router screens (routing only)
src/core/            Pure game engine — no React, no React Native, no I/O
src/state/           App state store and persistence adapters
src/ui/              Reusable presentational components
src/theme/           Colours, spacing, typography
assets/              Fonts, sounds, images
docs/                Project documentation
```

## Getting started

The Expo project has not been scaffolded yet (milestone M1). Until then there is nothing to install or run.

Once scaffolded:

```bash
npm install
npm start          # Expo dev server
npm test           # unit tests
npm run lint
```

## Working rules

1. Never assume game rules. Unresolved rules are documented, not guessed.
2. Game logic stays separate from UI. `src/core` must never import from `src/ui`, `src/state`, or React Native.
3. Existing working code is never deleted without approval.
4. Everything goes through Git; `main` stays releasable.
5. Important functionality is tested.
6. Work happens in small, verifiable milestones.

## Licence

Not yet decided.
