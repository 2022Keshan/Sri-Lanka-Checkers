# src/ui

Presentational components and screens for M4.

Rules:

- Components receive data and callbacks through props; no game rules here.
- Colours, spacing, type and elevation come from `src/theme`; no hard-coded values.
- May import `src/core` for types and read-only data helpers (`createGeometry`,
  `createInitialState`, `createInitialBoard`, piece classification). It must not
  call move generation, legality, status or apply/undo, which belong to the game
  controller in `src/state`.
- Never mutate engine state.

Current (M4.1):

| Path | Role |
|---|---|
| `screens/HomeScreen.tsx` | Title screen; opens the prototype |
| `screens/GameScreen.tsx` | Gameplay prototype composition |
| `components/GameHeader.tsx` | Wordmark, back and rules entry points |
| `components/PlayerPanel.tsx` | Side, material, captured count, turn state |
| `components/GameBoard.tsx` | 144-square board driven by engine data |
| `components/BoardSquare.tsx` | One cell plus its highlight states |
| `components/Piece.tsx` | Ivory/ebony man and king, native views only |
| `components/GameControls.tsx` | Four controls, disabled until implemented |
| `components/PieceShowcase.tsx` | Design reference for all four pieces |
| `viewModel.ts` | Display-only material count and geometry |

Not implemented in M4.1: selection, legal-move highlighting, capture chains,
undo, restart, rules screen, animation, landscape layout.

Layout rules learned in M4.1-R1: every compact label is single-line with an
explicit `maxFontSizeMultiplier` of `layout.maxFontScale`; controls use a
two-column grid; the status pill sizes to its content. `PieceShowcase` is
development-only and must be removed from the gameplay screen in M4.3.
