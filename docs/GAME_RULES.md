# Game Rules — Sri Lankan Dam (12×12)

Status: **APPROVED**
Rules version: `1.0.0` (approved 2026-12-07)
Rules owner: the user
Supersedes: `0.1-draft` (10×10 provisional baseline) and `0.3-draft` (questionnaire)
Implementation gate: M3 may start against these rules.

## 1. What this game is

This is a **modern family variant** of Sri Lankan traditional Dām, played on 12×12 squares with 30 pieces per player. It is inspired by the traditional game and keeps its board, material, flying Kings and compulsory capture, but it is **not** a reproduction of the rules recorded by H. Parker in 1909.

| Rule | Parker's Dām (1909) | This game (approved v1.0.0) |
|---|---|---|
| Board, material | 12×12, 30 each, five rows | Same |
| Men step | Forward **and backward** | **Forward only** |
| Men capture | Backward capture not excluded | Forward **and backward** |
| Compulsory capture | Yes | Yes |
| Longest capture required | No | No |
| Chain completed in one turn | Yes | Yes |
| Promotion mid-chain | Not stated | No |
| King movement | Flying | Flying |
| King multi-capture | Along one diagonal, may turn at the board edge | **Free to turn after every jump** |

Both variants share compulsory capture and free choice of chain. The two deliberate departures are forward-only men and free-turning Kings. The app, the store listing and the in-app rules screen must describe the game as a modern variant; they must not claim to reproduce Parker's rules exactly.

## 2. Approved rules

Every rule below is confirmed by the user on 2026-12-07 and is implemented by the matching value in `DEFAULT_RULES` (`src/core/rules.ts`, version `1.0.0`).

### Board and setup

> **R1** — The board is 12×12 squares (144 total), with 72 playable squares. Playable squares are the dark squares. *Confirmed by: user, 2026-12-07. (Q15 A)*

> **R2** — Each player starts with 30 ordinary pieces, placed on the five rows nearest that player. The two middle rows are empty, for 60 pieces in total. The setup is symmetric. *Confirmed by: user, 2026-12-07.*

> **R3** — Algebraic notation is used for squares and move records. *Confirmed by: user, 2026-12-07 (M0 decision, retained).*

### Ordinary pieces

> **R4** — An ordinary piece moves one square diagonally forward onto an empty playable square. It may not move backwards and may not land on an occupied square. *Confirmed by: user, 2026-12-07. (Q1 B)*

> **R5** — An ordinary piece captures by jumping an adjacent enemy piece diagonally, forwards or backwards, and landing on the empty square immediately beyond. *Confirmed by: user, 2026-12-07. (Q5 A)*

> **R6** — Capturing is compulsory: if any legal capture exists, the player must play a capture. *Confirmed by: user, 2026-12-07. (Q2 A)*

> **R7** — When several capture sequences exist, any of them may be played. There is no maximum-capture or majority rule. *Confirmed by: user, 2026-12-07. (Q3 A)*

> **R8** — A capture sequence must be continued until no further capture is available with the same piece. The player may not stop early. *Confirmed by: user, 2026-12-07. (Q4 A)*

> **R9** — Captured pieces are removed at the end of the sequence. No piece may be jumped twice in one sequence. *Confirmed by: user, 2026-12-07. (Q8 A)*

### Promotion — Dama (දාමා)

> **R10** — An ordinary piece promotes to a King only if it **ends its turn** on the opponent's last row. A piece that reaches the last row in the middle of a capture sequence does not promote; it continues the sequence as an ordinary piece, and promotes only if the sequence ends on that row. *Confirmed by: user, 2026-12-07. (Q6 A)*

> **R11** — A King is visually distinct from an ordinary piece. *Confirmed by: user, 2026-12-07.*

### Kings

> **R12** — A King moves any number of empty squares along a diagonal. *Confirmed by: user, 2026-12-07. (Q1 B, C8)*

> **R13** — A King captures an enemy piece at any distance along a diagonal, landing on any empty square beyond it. *Confirmed by: user, 2026-12-07. (Q9 A)*

> **R14** — A King may change direction after every jump, capturing along any diagonal. Its whole sequence is one turn, subject to R6 and R8. *Confirmed by: user, 2026-12-07. (Q7 B)*

### Endings

> **R15** — A player loses when they have no pieces left, or when they have no legal move on their turn (blockade). *Confirmed by: user, 2026-12-07. (Q10 A)*

> **R16** — The game is drawn when 25 consecutive moves by each side (50 plies) contain no capture and no move by an ordinary piece. King moves do not reset this counter. *Confirmed by: user, 2026-12-07. (Q11 A)*

> **R17** — The game is drawn immediately when both players have only Kings left (King versus King). *Confirmed by: user, 2026-12-07. (Q11 C)*

> **R18** — Threefold repetition is not a draw in v1. There is no clock or move limit. *Confirmed by: user, 2026-12-07. (Q11 B and Q16 rejected/deferred)*

### Play conventions

> **R19** — The player at the bottom of the screen, playing the ivory pieces, moves first. The board is oriented with the main diagonal running from bottom-right to top-left. *Confirmed by: user, 2026-12-07. (Q12 A + C)*

> **R20** — Illegal moves are never offered as legal destinations. Tapping an illegal square explains the reason briefly, for example "capture is compulsory". *Confirmed by: user, 2026-12-07. (Q13 A)*

> **R21** — Undo is unlimited in local two-player play, one move at a time. *Confirmed by: user, 2026-12-07. (Q14 A)*

## 3. Consistency review

No contradiction remains between movement, capture, promotion and King rules. The interactions that needed an explicit answer:

| Interaction | Resolution |
|---|---|
| Men move forward only (R4) but may capture backwards (R5) | Deliberate, not a contradiction: stepping and capturing are separate rules. A backward capture is legal even though a backward step is not. |
| Chain must continue (R8) with no mid-chain promotion (R10) | Reaching the last row mid-chain neither promotes nor ends the turn. The piece keeps capturing as an ordinary piece; promotion applies only to the square where the turn ends. |
| Capture compulsory (R6) with free choice of chain (R7) | The player must capture, but may choose any available sequence, including a shorter one. |
| Blockade loss (R15) with compulsory capture (R6) | A player with no capture and no quiet move loses. Having a capture available always means having a legal move. |
| Quiet-move draw (R16) with compulsory capture (R6) | A capture always resets the counter, so a position with a capture cannot count as quiet. |
| King vs King draw (R17) with quiet-move draw (R16) | R17 is immediate and takes precedence; R16 never needs to run once both sides have only Kings. |
| Free-turning Kings (R14) with no piece jumped twice (R9) | A King may pass over the same empty squares repeatedly, but each captured piece leaves the board at sequence end and cannot be counted twice. |

## 4. Deferred rules (not in v1)

| Item | Decision | Revisit |
|---|---|---|
| Threefold repetition draw | Not implemented; requires position hashing | v1.1 |
| Optional rule variants in-app | Not shipped; one approved rule set only | Post-v1 (ADR-010 explicitly keeps a single rule set) |
| Clock or per-move timer | None | M5 at the earliest |
| Draws on material other than King vs King | Not defined | v1.1 |
| Historical Parker mode | Not shipped | Only if requested; it would be a separate `RuleSet` |

## 5. Decision log

| Date | Q | Decision |
|---|---|---|
| 2026-12-07 | Q1 | B — modern family variant; men move forward only |
| 2026-12-07 | Q2 | A — captures compulsory |
| 2026-12-07 | Q3 | A — any capture sequence allowed, no maximum |
| 2026-12-07 | Q4 | A — chain must be completed |
| 2026-12-07 | Q5 | A — men capture backwards and forwards |
| 2026-12-07 | Q6 | A — no promotion mid-chain; promotion on turn end only |
| 2026-12-07 | Q7 | B — Kings may change direction between jumps |
| 2026-12-07 | Q8 | A — a piece may not be jumped twice |
| 2026-12-07 | Q9 | A — flying King lands anywhere beyond the captured piece |
| 2026-12-07 | Q10 | A — loss on no pieces or no legal move |
| 2026-12-07 | Q11 | A + C — 25 quiet moves per side; immediate King vs King draw |
| 2026-12-07 | Q12 | A + C — bottom player first; main diagonal bottom-right to top-left |
| 2026-12-07 | Q13 | A — illegal moves explained |
| 2026-12-07 | Q14 | A — unlimited undo |
| 2026-12-07 | Q15 | A — dark squares playable |
| 2026-12-07 | Q16 | A — no clock or move limit |

## 6. Traceability

| Question | Rule | `DEFAULT_RULES` field |
|---|---|---|
| Q1 | R4, R12 | `pieces.menMoveBackwards`, `kings.flying` |
| Q2 | R6 | `captures.compulsory` |
| Q3 | R7 | `captures.longestChainRequired` |
| Q4 | R8 | `captures.chainMustContinue` |
| Q5 | R5 | `pieces.menCaptureBackwards` |
| Q6 | R10 | `promotion.promotesDuringChain`, `promotion.requiresTurnEndOnLastRow` |
| Q7 | R14 | `kings.mayChangeDirectionBetweenJumps` |
| Q8 | R9 | `captures.samePieceMayBeJumpedTwice`, `captures.removeCapturedAtEndOfChain` |
| Q9 | R13 | `kings.landsAnywhereBeyondCapture` |
| Q10 | R15 | `endings.lossWhenNoPieces`, `endings.lossWhenNoLegalMove` |
| Q11 | R16, R17, R18 | `endings.drawAfterQuietMovesPerSide`, `endings.immediateKingVsKingDraw`, `endings.threefoldRepetitionDraw` |
| Q12 | R19 | `interaction.firstMove`, `interaction.boardOrientation` |
| Q13 | R20 | `interaction.explainIllegalMoves` |
| Q14 | R21 | `interaction.undo` |
| Q15 | R1 | `board.playableSquareColour` |
| Q16 | R18 | `interaction.clock` |

## 7. Sign-off checklist

- [x] Q1–Q16 answered
- [x] Every answer recorded with a source and date
- [x] No contradiction between sections 2, 3 and 4
- [x] Header status `APPROVED`, version `1.0.0`
- [x] `DEFAULT_RULES` matches section 2 exactly, with a test asserting each value
- [x] Rules screen text plan matches section 2 (screen arrives with M4)
- [x] Release-config gate checks `boardSize === 12` and `version === 1.0.0`

Signed off by the user, 2026-12-07, answering the 16-question questionnaire.

## 8. Sources

| Source | Used for | Reliability |
|---|---|---|
| User, 2026-12-07 | Authoritative for every approved rule R1–R21 | Authoritative for this project |
| H. Parker, *Ancient Ceylon* (1909), p. 584–585; transcribed in Ludii Portal, "Dam (Sri Lanka)" — https://ludii.games/variantDetails.php?keyword=Dam&variant=163 | Historical comparison: backward men, King edge-turn, compulsory capture | Primary historical source; silent on draws and stalemate |
| Mats Winther, "International / Polish Checkers Variants" — https://mats-winther.github.io/bg/checkersvariants.htm | Historical comparison: no maximum-capture rule; capture compulsory | Secondary summary, consistent with Parker |
| Edgepedia, "Draughts (12×12)" — https://edgepedia.org/draughts-12x12 | Canadian/International contrast | Tertiary compilation; contrast only |
| Ceylon Chat "Dam" — https://ceylonchat.com/games/dam | Modern local casual app, maximum-capture variant | **Not authoritative** for traditional rules |
