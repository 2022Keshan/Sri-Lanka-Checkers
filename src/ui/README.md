# src/ui

Gameplay components and screens through M9.

History uses a FlatList for the latest 200 results, with mode and difficulty filters. Details and replay live inside the History route. Back leaves playback before details. ConfirmDialog guards both deletion actions. Statistics renders retained results by mode and difficulty.

Replay passes readOnly to GameBoard and supplies completed positions, the previous move and a coordinate line for all landings. Automatic steps pause in the background. Manual seeking and exit cancel playback. App and system motion settings govern board transitions. No gameplay controller, computer turn, hint or save handler is mounted in replay.

useAssistance runs one bounded recommendation for a human decision. It watches focus, foreground state and motion preferences. The board uses a star and numbered steps with accessible labels. GameBoard compares consecutive presentations through motion.ts and mounts one TravelLayer with a native transform. Undo, loss of focus and disabled motion remove the overlay. The animation never commits a move. The live toolbar uses six 44 dp controls and wraps without changing the board measurements.

Rules:

- Components receive data and callbacks through props; no game rules here.
- Colours, spacing, type and elevation come from `src/theme`; no hard-coded values.
- May import `src/core` for types and read-only data helpers. It must not call
  move generation, legality, status or apply/undo; the gameplay controller in
  `src/state` is the only route to those.
- `gameViewModel.ts` is the one place that translates a `GameSession` into paint
  instructions. The screen consumes that view model and never derives legality.
- Never mutate engine state.

Current (M5):

| Path | Role |
|---|---|
| `screens/HomeScreen.tsx` | Title screen; starts a new match |
| `screens/GameScreen.tsx` | Playable match: panels, board, message, result, dialogs |
| `screens/RulesScreen.tsx` | In-app rules reference mirroring `GAME_RULES.md` v1.0.0 |
| `components/GameHeader.tsx` | Wordmark, back and rules entry points |
| `components/PlayerPanel.tsx` | Side, material, captured count, turn state |
| `components/GameBoard.tsx` | Production board: any engine position, taps, modes, states |
| `components/BoardSquare.tsx` | One cell; paint, press reporting and accessibility |
| `components/Piece.tsx` | Ivory/ebony man and king, native views only |
| `components/GameControls.tsx` | Undo, Restart, Rules, Sound and Menu |
| `components/GameResultBanner.tsx` | Winner or draw, reason, Play Again and Main Menu |
| `components/ConfirmDialog.tsx` | Restart and leave-match confirmations |
| `components/PieceShowcase.tsx` | Development-only design reference; not used by the app |
| `boardLayout.ts` | Frame-aware, capped board sizing |
| `pieceLayout.ts` | Pure piece geometry, cell-to-diameter contract |
| `viewModel.ts` | Display-only material count and geometry |
| `gameViewModel.ts` | Highlight map, message and result from a `GameSession` |

## Gameplay data flow (M5)

`app/game.tsx` owns `useGameSession()` and passes the session plus callbacks to
`GameScreen`. A tap goes to the pure session, which asks the engine what is
legal and returns a new session. `buildGameView(session)` then produces:

- the board to paint (`displayBoard`, so a chain piece sits at its landing);
- a `highlights` map keyed by engine square, in a fixed priority order:
  previous move, selectable or compulsory-capture pieces, selected piece,
  destinations, the active chain landing, then pieces awaiting removal;
- one concise message and, once the engine status ends, the result copy.

`GameScreen` owns only presentation state: the board cell size and whether the
restart or leave confirmation is open. It never keeps its own game history.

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
frame. The match uses the measured safe width as both limits. The content scrolls vertically when needed.

Static cells are Views; playable cells become Pressables only on an interactive
board. `disabled` and `readOnly` attach no handler. The match passes no handler
once the engine reports an ending.

## Piece contract (M4.3)

`Piece` takes `color`, `king`, `size` and optional `faded`. All sub-element
sizes come from `computePieceMetrics(size)` in `pieceLayout.ts`: rim, two
engraved rings, core, crown bar, three crown points, crown offset and edge
highlight. Engraving is skipped below 14 dp; the body never drops below 8 dp;
crown points are narrowed so three always fit the bar.

`pieceDiameterForCell(cellSize)` is the only cell-to-piece calculation and uses
`layout.pieceScale`. Pieces are memoised and classified only through the
engine's `colorOf`/`isKing`; the enclosing square owns the accessibility label.
`faded` is the only externally supplied piece state and marks a piece awaiting
removal.

`GameBoard` passes that state from the `pending-removal` square highlight and
nothing else. Geometry is pure and unit-tested from 8 to 60 dp.

M5-R1 uses five 48 by 44 dp native icons with spoken labels and wrapping
below 272 dp of usable width. Counts can wrap. Turn badges retain full labels.
The board has a 4 dp inset per edge. Pieces use 86% of each cell before rounding.
The original emblem stays on Home. PieceShowcase remains development-only.

## M7 navigation

Home offers Continue Game for an active match. New Game defaults to Local Multiplayer. Player vs Computer exposes four difficulty choices, Ivory/Ebony/Random and one human name. Online play remains disabled. Confirmation protects unfinished matches. Current computer matches label the assigned opponent Computer. Settings still edits both future default names.

While Ebony thinks, the screen shows the level, suppresses selectable markers and locks square taps. Previous move markings and controls remain available. Leaving the screen or opening a confirmation pauses the opponent.

`Preferences.tsx` contains these screens and shared controls. `useNavigationGuard` locks a route after a navigation tap until focus returns. Rules opens over the game. Hardware Back on a focused match follows the header's leave flow. The approved M5-R1 board and toolbar are unchanged.
