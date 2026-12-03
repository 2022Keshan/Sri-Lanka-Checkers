# Game Rules — Sri Lankan Checkers (10×10)

Status: **UNRESOLVED — no rule may be implemented until this document is approved**
Rules owner: the user (or a nominated experienced player)
Rules version: `0.1-draft`

## Why this document exists

Sri Lankan checkers is a traditional game, played with local and family variations. Published sources disagree, and a 10×10 draughts family shares traits with international draughts while differing in local play. This project therefore assumes **nothing**. Every rule below is either confirmed, explicitly provisional, or open.

Rule for the team: if a behaviour is not written and approved here, it does not get coded.

## 1. Open questions (blocking)

Each question needs an answer before milestone M3. Answers are recorded in section 4.

### 1.1 Board and starting position

| # | Question | Impact if wrong |
|---|---|---|
| Q1 | Are pieces placed on dark squares only, 50 playable squares? | Board model, move generation |
| Q2 | How many pieces per player — 20, 15, or another count? | Starting layout, all fixtures |
| Q3 | Which rows hold the starting pieces (4 rows, 3 rows, other)? | Starting layout |
| Q4 | Is the board's rank orientation fixed (e.g. "rank 1 nearest the player")? | Notation, UI orientation |

### 1.2 Men

| # | Question | Impact if wrong |
|---|---|---|
| Q5 | Do men capture forwards only, or forwards and backwards? | Move generation |
| Q6 | Are captures compulsory? | Whole interaction model |
| Q7 | If several captures exist, must the player take the maximum, or any? | Move filtering, UI hints |
| Q8 | Must a capture chain continue until no further capture is available? | Turn model |

### 1.3 Kings

| # | Question | Impact if wrong |
|---|---|---|
| Q9 | Does a man promote on reaching the far row, or must it stop and promote on a later turn? | Apply-move logic |
| Q10 | Can a man promote mid-capture and continue capturing as a king? | Capture resolution |
| Q11 | Can a king move any distance along a diagonal ("flying king")? | Move generation |
| Q12 | Can a flying king capture at a distance, landing anywhere beyond the captured piece? | Move generation |
| Q13 | May a king capture the same piece twice? May a piece be jumped twice in one turn? | Capture validation |

### 1.4 Draws and endings

| # | Question | Impact if wrong |
|---|---|---|
| Q14 | What ends the game — no pieces left, no legal moves, both? | Status logic |
| Q15 | Is a draw declared after N moves without a capture, or without a man move? | Status logic |
| Q16 | Is threefold repetition a draw? | Status logic |
| Q17 | Are there draw rules for king-versus-king or small material? | Status logic |
| Q18 | Is there a move or time limit in casual play? | Optional feature |

### 1.5 Interaction conventions

| # | Question | Impact if wrong |
|---|---|---|
| Q19 | Preferred visual: which colour moves first? | Initial state |
| Q20 | Should illegal moves be blocked silently or explained? | UX |
| Q21 | Is undoing a move allowed in local two-player? | Feature set |

## 2. Candidate baseline (PROVISIONAL — not approved, not implemented)

The following is written down only so reviewers have something concrete to accept, amend, or reject. It is a common 10×10 rule family. **It is not a claim about Sri Lankan rules.**

- 10×10, dark squares only, 20 pieces each on the first four rows.
- Men move one square diagonally forward; capture forward and backward by jumping an adjacent enemy piece to the empty square beyond.
- Captures compulsory; when a choice exists, the player must take the sequence capturing the most pieces.
- A capture chain must be completed in one turn.
- A man reaching the far row becomes a king and the turn ends.
- Kings move and capture any distance along a diagonal, landing anywhere beyond the captured piece, and may not jump the same piece twice.
- No legal move or no pieces = loss; 25 moves without capture or man move = draw.

If any line above is wrong for Sri Lankan play, say so and it will be replaced. Nothing here is coded until this section becomes section 3.

## 3. Approved rules

_Empty. Filled in only from confirmed answers. Nothing approved yet._

Format for each rule:

> **R1** — Statement. *Confirmed by: name, date.*

## 4. Decision log

| Date | Question | Decision | Decided by |
|---|---|---|---|
| — | — | — | — |

## 5. Sign-off checklist

Before M3 begins, all of the following must be true:

- [ ] Q1–Q21 answered
- [ ] Every answer recorded in section 3 with a source
- [ ] `docs/GAME_RULES.md` status changed to `APPROVED`
- [ ] `DEFAULT_RULES` in `src/core/rules.ts` matches section 3 exactly
- [ ] Engine test fixtures reflect approved rules
- [ ] In-app "Rules" screen text matches section 3
- [ ] Rules version number incremented and shown in the app

## 6. Sources

| Source | Used for | Status |
|---|---|---|
| User / nominated player | Authoritative rules | Pending |
| Local club or tournament rules | Cross-check | Not consulted |

Published online descriptions of "Sri Lankan draughts" will be listed here with a link and a note on reliability once reviewed. None have been adopted.
