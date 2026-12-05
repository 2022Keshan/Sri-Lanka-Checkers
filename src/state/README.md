# src/state

Session state and persistence adapters.

Planned for M4: a Zustand store holding the current game, selection and undo stack, delegating every rule decision to `src/core`.

Zustand is deliberately **not installed** yet (M1 adjustment). It arrives with the first store in M4.

Boundary: may import from `src/core`; must not import from `src/ui` or `app`.
