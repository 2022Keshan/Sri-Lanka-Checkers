# src/core

Pure game engine. **No gameplay exists yet** - this folder is intentionally empty of logic until `docs/GAME_RULES.md` is approved (milestone M2/M3).

## Boundary rules

- No imports from React, React Native, Expo, `src/ui`, `src/state` or `app`.
- No I/O, no clock, no randomness inside the engine.
- Every public function is pure and returns new state.
- Rules live in a single `RuleSet` object, never as scattered constants.

The `isolation` test in `__tests__` enforces the import ban.
