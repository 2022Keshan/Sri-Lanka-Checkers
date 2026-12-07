# src/core

Pure game engine. **No gameplay logic exists yet** — `rules.ts` holds the approved, frozen `RuleSet` (v1.0.0, `docs/GAME_RULES.md`); move generation and game rules arrive with milestone M3.

## Boundary rules

- No imports from React, React Native, Expo, `src/ui`, `src/state` or `app`.
- No I/O, no clock, no randomness inside the engine.
- Every public function is pure and returns new state.
- Rules live in a single `RuleSet` object, never as scattered constants.

The `isolation` test in `__tests__` enforces the import ban.
