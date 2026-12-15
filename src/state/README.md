# src/state

Session state and persistence adapters.

## M9

The existing match envelope adds optional id, duration in milliseconds and paths (one origin and landing list per ply). Legacy saves start timing from zero and use a stable creation-based ID. The core serializer stays unchanged. Game focus and AppState drive active(). A monotonic clock accumulates on commit and pause. Restart starts a new identity and timer.

History uses sl.history version 1, newest first. Each record holds a summary, a separate replay string and checksums for each. Validate fields, discard invalid or duplicate summaries and retain at most 200. Each key has a serial writer with one pending revision. Undo from a terminal position removes that ID. A restored unfinished match takes precedence over a conflicting result.

Statistics consumes filtered rows in newest-first order. Divide human wins by all computer games including draws. Scan oldest first for streaks, resetting on losses or draws. Local totals use colours. Replay deserializes the starting state, resolves each path against engine moves and applies it without a live controller.


M8 keeps the version 1 settings envelope. Missing hints and animations default on. Missing reducedMotion and haptics default off. Reset affects preferences only. The match and engine schemas stay unchanged.

useGameSession dispatches a single tactile pulse alongside the existing sound cues. useComputerTurn handles the intermediate jump pulses. The final landing stays with the session. Selectable origins use one legalMoves query and deduplicate by square.

Current modules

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
## Offline opponent

Computer matches store the resolved computerSide. Older records default to Ebony. Local records keep the original version 1 shape. Computer records add difficulty and side and use the same engine payload. The settings schema is unchanged.

The screen supplies focus and dialog state to useComputerTurn. A generation number invalidates delayed and running searches. The session checks position identity before applying an engine move, dispatching audio and notifying the save layer once. Undo reverses a pending human move or a completed human and computer pair in one persistence update. A pending human capture still cannot be undone.

## Local persistence

The app root waits for `library.load()` before mounting interactive routes. The singleton in `library.ts` adapts AsyncStorage to `createLibrary` in `persistence.ts`. Tests inject a memory adapter. The match record contains engine JSON from `serialize`, never the temporary display board. Reads call `deserialize`. The hook forwards only changed engine references. A stale callback cannot commit over a newer position.

Each key has a single writer. A new pending value replaces any queued intermediate revision. A failed write stays pending for retry on the next change, exit or background flush. Partial captures never enter this queue. Terminal positions stay marked complete.

`settings.ts` validates version 1 settings and normalizes names. `bindSound.ts` synchronizes the audio service and settings in both directions. Future names and current match names have separate actions.
