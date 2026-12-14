# src/state

Session state and persistence adapters.

Current (M5):

| Path | Role |
|---|---|
| `gameSession.ts` | Pure offline two-player session over the engine |
| `useGameSession.ts` | Advances a synchronous session reference on each action, then dispatches tap sounds outside React state updaters |

## Session contract

`createGameSession(engineState?)` wraps an engine state and adds only what the
interface needs: the selected square, the landing prefix of an unfinished
capture chain, the origin of the moving chain piece, the previous completed
move and one feedback line.

The engine stays authoritative for legal moves, compulsory capture, promotion,
turn order, undo and endings. The session never re-implements a rule; it asks
`legalMovesFrom`, filters complete moves by the chosen landing prefix and calls
`applyMove` exactly once when the prefix matches a complete engine move.

Helpers used by the view model: `selectableSquares`, `capturingSquares`,
`destinationOptions`, `pendingCaptures`, `displayBoard`, `isCaptureRequired`,
`isChainActive`, `undoSession` and `restartSession`.

Capture chains are progressive but never commit early: `applyMove` is not
called until a tapped landing completes a legal engine move. Captured pieces
stay on the supplied board and are painted as pending removals.

Undo delegates to `canUndo`/`undo`; restart builds a fresh engine initial state.

Boundary: may import from `src/core`; must not import from `src/ui` or `app`.
No persistence is implemented in M5; the match lives only in memory.
