# Game Rules — Sri Lankan Dam (12×12)

Status: **DRAFT — awaiting user sign-off**
Rules owner: the user (or a nominated experienced player)
Rules version: `0.3-draft` (2026-12-07)
Supersedes: `0.1-draft` (10×10 provisional baseline) and the 10×10 project configuration in the M0 documents.

No rule in this file may be implemented until section 5 says APPROVED. Unanswered questions are listed in section 3; nothing is filled in silently.

## 1. Confirmed requirements

Source for every rule in this section: **the user, 2026-12-07** (message "M2 – Rules Questionnaire"). These are authoritative for this project. Public descriptions are used only to cross-check and to expose gaps, never to override the user.

| ID | Rule | Source | Status |
|---|---|---|---|
| C1 | The board is 12×12 squares (144 total). Only one square colour is playable. | User | Confirmed |
| C2 | Each player starts with 30 pieces. | User | Confirmed |
| C3 | Pieces occupy the first five rows on each player's side; the two middle rows start empty. Total 60 pieces. | User | Confirmed |
| C4 | The setup is symmetric for both players. | User | Confirmed |
| C5 | Ordinary pieces move diagonally one square at a time, towards the opponent's side, onto an empty playable square. A piece may not land on an occupied square. | User | Confirmed |
| C6 | A capture is made by jumping diagonally over an adjacent enemy piece, landing on the empty square immediately beyond; the jumped piece is removed. | User | Confirmed |
| C7 | An ordinary piece that reaches the opponent's final row becomes a King (Dama, දාමා). | User | Confirmed |
| C8 | A King moves any distance along a diagonal, and can capture at a distance. | User | Confirmed |
| C9 | Kings must be visually distinguishable from ordinary pieces. | User | Confirmed |
| C10 | A player wins when all the opponent's pieces have been captured. | User | Confirmed |
| C11 | The game is offline two-player, alternating turns, on one device. | User + M0 | Confirmed |

Note on C1: some sources say play is on the *white* squares, others the *dark* squares. This is a naming convention, not a geometry difference — playable squares are every other square on the board. The user's requirement is to render them dark (C1 rendering note). See Q15.

## 2. Identity conflict that must be decided first

Two different games are documented under a Sri Lankan name. The user's confirmed requirements match neither exactly.

| Aspect | "Sri Lankan Dām" (Parker, *Ancient Ceylon*, 1909, p. 584; transcribed by Ludii) | "Sri Lankan / Canadian checkers" (12×12, International rules) | This project's confirmed requirements |
|---|---|---|---|
| Board | 12×12, 30 each, five rows | 12×12, 30 each, five rows | 12×12, 30 each, five rows |
| Ordinary move | Diagonally **forward or backward** | Diagonally forward only | **Forward only** |
| Capture direction | Not stated explicitly | Forward and backward | Not stated |
| Compulsory capture | Yes (secondary sources) | Yes | Not stated |
| Must take the longest chain | **No** (per Mats Winther's summary) | **Yes** | Not stated |
| King | Flying; multiple captures along the same diagonal, may turn at the board edge onto the crossing diagonal | Flying; may change direction freely between jumps | Flying; unrestricted direction |
| Promotion during a chain | Not stated | No mid-jump promotion | Not stated |

Consequence: the combination "forward-only men + no maximum-capture rule + free-turning king" is a **modern or family variant**, not the 1909 game. That is a legitimate choice for an app, but it must be recorded as such, and the in-app rules screen must not claim historical authenticity it does not have.

## 3. Open decisions (blocking)

Each answer goes into section 5 with a source and a date.

### Q1 — Which game is this? (the identity decision)

- **A. Documented Dām (Parker 1909):** men move forward *and* backward; capture compulsory; longest chain *not* required; king captures along one diagonal and may turn only at the board edge.
- **B. Your confirmed spec (forward-only men), with policy choices below.** This is the project baseline unless you say otherwise.
- **C. Canadian-style:** forward-only men, compulsory maximum capture, free-turning flying kings.

Recommendation: **B**, recorded as "Sri Lanka Checkers — modern family variant", because it is what you specified and C is a different, well-known game. Choosing A would require changing C5.

### Q2 — Are captures compulsory?

Options: (a) yes, a capture must be taken when one exists; (b) no, any legal move may be played; (c) compulsory only for men, optional for kings (rare).

Impact: decides whether move generation filters or merely flags captures. Affects every fixture.

Recommendation: **yes**. Both documented variants are compulsory, and every local player will expect it.

### Q3 — When several captures exist, must the maximum be taken?

Options: (a) any capture is allowed (no majority rule); (b) the sequence capturing the most pieces must be played; (c) the player must capture with the piece that has the longest chain, even on a tie of length.

Impact: filter in move generation, plus a UI hint. Changes legal-move sets and therefore tests and future AI.

Recommendation: **a (any)** for the documented Dām and for B; note that this is the single largest difference from International/Canadian play. If your players insist on "take the most", choose **b**.

### Q4 — Must a capture chain continue until no further capture is possible?

Options: (a) yes, a turn = the whole chain, and the player cannot stop early; (b) the player may stop after any jump.

Impact: turn model and animation sequencing.

Recommendation: **a**. This is universal in the family and matches C6.

### Q5 — May ordinary pieces capture backwards?

Options: (a) yes, forward and backward, even though men only step forward; (b) no, capture only forwards.

Impact: move generation only for captures.

Recommendation: **a**, as both documented variants allow it and it is the commonly expected rule. If you want strict symmetry with C5, choose **b**.

### Q6 — What happens when a man reaches the promotion row in the middle of a chain?

Options: (a) it is not promoted mid-chain; it finishes the chain as a man, and promotes only if it ends its turn on the last row; (b) it promotes immediately and continues the chain as a King; (c) it promotes and the turn ends immediately.

Impact: promotion logic inside apply-move, and the hardest class of engine test.

Recommendation: **a** (Canadian/International behaviour), because (b) makes chain resolution and move selection significantly more complex and is a rarer local rule.

### Q7 — How do Kings capture multiple pieces?

Options: (a) along one diagonal per turn, but may turn onto the crossing diagonal when a capture lands it on the board edge (Parker's rule); (b) freely, changing direction after every jump.

Impact: King jump graph.

Recommendation: **b** for simplicity and because you specified unrestricted flying kings; **a** only if you want the 1909 rule.

### Q8 — May the same enemy piece be jumped twice in one chain?

Options: (a) no, a piece is captured once and removed at the end of the chain; (b) yes, it stays on the board until the chain ends and may be jumped again.

Impact: capture validation and removal timing.

Recommendation: **a**. All sources agree; (b) is effectively a bug in most implementations.

### Q9 — May a flying King land anywhere beyond the captured piece?

Options: (a) any empty square beyond it on the same diagonal; (b) only the first empty square (short king landing).

Impact: King move generation.

Recommendation: **a**, as you specified and as both variants play.

### Q10 — Besides capturing everything, does a player lose when they have no legal move?

Options: (a) loss on no pieces **or** no legal move (blockade); (b) loss only when no pieces remain; a blocked player passes or the game is a draw; (c) draw on blockade.

Impact: status logic; without an answer the app can reach a state with no legal move and no result.

Recommendation: **a**. The user's own note asks for this clarification; Parker is silent on it, so this is a deliberate project decision.

### Q11 — Draw conditions

Options (pick any):
- (a) N consecutive moves by each side with no capture and no man move → draw. Proposed **N = 25** (i.e. 50 plies), the International/Canadian standard; Ceylon Chat uses 50 moves (100 plies).
- (b) threefold repetition of the same position with the same side to move → draw.
- (c) King versus King only → draw after a set number of moves, or immediately.
- (d) no draw rule at all: play continues until a win.

Impact: status logic plus a position-history store; (b) needs hashing in v1.

Recommendation: **a (N = 25 moves each) plus (c) immediate draw for King vs King**, and defer (b) to v1.1 unless you ask for it. A no-draw game on a 12×12 board can run very long.

### Q12 — Who moves first, and how is the board oriented?

Options for first move: (a) the player at the bottom (ivory/white) moves first; (b) black moves first.

Options for orientation: (c) main diagonal runs bottom-right to top-left (the mirrored "Sri Lankan" board); (d) bottom-left to top-right (the common International/Canadian orientation).

Impact: initial state, notation, starting-layout parity.

Recommendation: **a + c**, matching the Sri Lankan mirrored board and the common local convention that the bottom player opens.

### Q13 — Are illegal moves blocked silently or explained?

Options: (a) illegal destinations never highlight, and a tap on one shows a short reason ("capture is compulsory"); (b) block silently; (c) allow the move and warn.

Impact: UI only, but it shapes the accessibility labels.

Recommendation: **a**.

### Q14 — Is undo allowed in local two-player?

Options: (a) yes, unlimited, one step at a time; (b) yes, but only the last move and only before the turn passes; (c) no.

Impact: state history in M4/M5, not the engine core.

Recommendation: **a**. It costs little and hot-seat players expect it.

### Q15 — Which colour should the playable squares be drawn?

Options: (a) dark squares playable, as you specified; (b) light squares playable, to match Parker's wording.

Impact: rendering only; geometry is identical. The choice only flips which squares carry pieces.

Recommendation: **a**. Keep the user's requirement and note the naming difference in the rules screen.

### Q16 — Is there a move or clock limit in casual play?

Options: (a) none; (b) optional per-move timer; (c) optional total clock.

Recommendation: **a** for v1. A clock is a M5+ feature and needs no rule decision now.

## 4. Provisional assumptions (planning only — not approved, not implemented)

These exist so the engine design in M3 can be estimated. They are what the code will do **if** the matching question is answered with the recommendation.

- Board 12×12, playable squares dark, 30 men each on five rows (C1–C4).
- Men step forward; capture forward and backward; capture compulsory; any maximal-or-not chain allowed (Q2 a, Q3 a, Q5 a).
- A chain must be completed in one turn (Q4 a).
- No promotion mid-chain; promotion only when the turn ends on the last row (Q6 a).
- Flying Kings: move any distance, capture at distance, land anywhere beyond, may change direction freely between jumps, no piece jumped twice (Q7 b, Q8 a, Q9 a).
- Loss on all pieces captured or no legal move (Q10 a).
- Draw: 25 moves each without capture or man move; King vs King immediate draw (Q11 a + c).
- Bottom player opens; main diagonal bottom-right to top-left (Q12 a + c).
- Illegal moves explained, not silent (Q13 a); undo enabled (Q14 a); no clock (Q16 a).

## 5. Approved rules

_Empty. Filled in only from confirmed answers, each with a source and date._

Format:

> **R1** — Statement. *Confirmed by: name, date.*

## 6. Decision log

| Date | Question | Decision | Decided by |
|---|---|---|---|
| 2026-12-07 | C1–C11 | 12×12, 30 pieces, five rows, flying Kings, win by capture | User |
| 2026-12-07 | Q1–Q16 | Pending | — |

## 7. Sign-off checklist

Before M3 begins:

- [ ] Q1–Q16 answered
- [ ] Every answer recorded in section 5 with a source
- [ ] No contradiction between sections 1, 4 and 5
- [ ] Header status changed to `APPROVED`
- [ ] `DEFAULT_RULES` in `src/core` matches section 5 exactly
- [ ] Engine fixtures derived from section 5, not from section 4
- [ ] In-app Rules screen text matches section 5
- [ ] Rules version incremented and shown in the app
- [ ] Release-config gate updated for 12×12

## 8. Sources

| Source | Used for | Reliability |
|---|---|---|
| User, 2026-12-07 | Authoritative requirements C1–C11, answers to Q1–Q16 | Authoritative for this project |
| H. Parker, *Ancient Ceylon* (1909), p. 584–585; rules transcribed in the Ludii Portal entry "Dam (Sri Lanka)" — https://ludii.games/variantDetails.php?keyword=Dam&variant=163 | Board, 30 pieces, backward men, King behaviour, edge-turn capture | Primary historical source; silent on draws and stalemate |
| Mats Winther, "International / Polish Checkers Variants" — https://mats-winther.github.io/bg/checkersvariants.htm | Compulsory capture; longest chain not mandatory; white squares | Secondary summary; consistent with Parker |
| Edgepedia, "Draughts (12×12)" — https://edgepedia.org/draughts-12x12 | Canadian/International comparison, draw and stalemate conventions | Tertiary compilation; useful only for the Canadian contrast |
| Ceylon Chat "Dam" — https://ceylonchat.com/games/dam | Modern local casual app: 8×8/10×10, maximum capture | **Not authoritative** for traditional rules; shows that popular local digital versions differ |
| Local players / club | Final arbitration where sources disagree | Not yet consulted |
