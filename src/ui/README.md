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

Current (M4.2):

| Path | Role |
|---|---|
| `screens/HomeScreen.tsx` | Title screen; opens the prototype |
| `screens/GameScreen.tsx` | Gameplay prototype composition; measures the board slot |
| `components/GameHeader.tsx` | Wordmark, back and rules entry points |
| `components/PlayerPanel.tsx` | Side, material, captured count, turn state |
| `components/GameBoard.tsx` | Production board: any engine position, taps, modes, states |
| `components/BoardSquare.tsx` | One cell; paint, press reporting and accessibility |
| `components/Piece.tsx` | Ivory/ebony man and king, native views only |
| `components/GameControls.tsx` | Four controls, disabled until implemented |
| `components/PieceShowcase.tsx` | Design reference for all four pieces |
| `boardLayout.ts` | Frame-aware, capped board sizing |
| `viewModel.ts` | Display-only material count and geometry |

## Board contract

`GameBoard` takes `board`, `geometry`, `cellSize`, optional `highlights`
(indexed by engine square), optional `onSquarePress(square)`, and `disabled` or
`readOnly`. It paints the supplied position and reports a tap; it never selects,
moves, promotes, changes turn or validates anything.

`SquareHighlight`: `none`, `selected`, `selectable`, `legal-destination`,
`capture-destination`, `compulsory-capture`, `capture-chain`,
`pending-removal`, `previous-origin`, `previous-destination`, `last-move`.
These are externally decided; the board only paints them.

Sizing comes from `computeBoardMetrics(availableWidth, availableHeight,
boardSize)`: subtract the frame inset, cap at `layout.boardMaxWidth`, floor to a
whole cell. Grid side is `cellSize × 12`, so rows and columns always meet the
frame.

Static cells are Views; playable cells become Pressables only on an interactive
board. `disabled` and `readOnly` attach no handler. The prototype is read-only.

Not implemented in M4.2: a gameplay controller, selection logic, legal-move
derivation, capture-chain interaction, undo, restart, rules screen, animation,
sound or landscape layout.

Layout rules learned in M4.1-R1: every compact label is single-line with an
explicit `maxFontSizeMultiplier` of `layout.maxFontScale`; controls use a
two-column grid; the status pill sizes to its content. `PieceShowcase` is
development-only and must be removed from the gameplay screen in M4.3.
