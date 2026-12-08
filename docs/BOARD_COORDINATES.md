# Board Coordinates and Indexing

Status: **normative for the engine and UI**
Approved rules: v1.0.0, R1 and R19
Last updated: 2026-12-08 (M3.1)

This document fixes the one mapping used by the engine, tests and the M4 board. Any new code that needs to turn a tap position, a name or an array index into a square must use the engine geometry helpers, not its own arithmetic.

## 1. Grid orientation

The board is drawn with **ivory at the bottom**, and ivory moves first (R19). The main diagonal runs from the bottom-right corner to the top-left corner (R19), which is the mirrored Sri Lankan orientation, not the usual chess orientation.

- Rows are numbered **0 at the top** (ebony's back row) down to **11 at the bottom** (ivory's back row).
- Columns are numbered **0 on the left** to **11 on the right**, seen from ivory's seat.
- Array index is row-major: `index = row * 12 + col`.

```
        file  a  b  c  d  e  f  g  h  i  j  k  l
row  0  rank12  #  .  #  .  #  .  #  .  #  .  #  .
row  1  rank11  .  #  .  #  .  #  .  #  .  #  .  #
row  2  rank10  #  .  #  .  #  .  #  .  #  .  #  .
row  3  rank 9  .  #  .  #  .  #  .  #  .  #  .  #
row  4  rank 8  #  .  #  .  #  .  #  .  #  .  #  .
row  5  rank 7  .  #  .  #  .  #  .  #  .  #  .  #
row  6  rank 6  #  .  #  .  #  .  #  .  #  .  #  .
row  7  rank 5  .  #  .  #  .  #  .  #  .  #  .  #
row  8  rank 4  #  .  #  .  #  .  #  .  #  .  #  .
row  9  rank 3  .  #  .  #  .  #  .  #  .  #  .  #
row 10  rank 2  #  .  #  .  #  .  #  .  #  .  #  .
row 11  rank 1  .  #  .  #  .  #  .  #  .  #  .  #
```

`#` is a playable dark square, `.` is unplayable light. `a1` is the bottom-left `.`, `l1` is the bottom-right `#`.

## 2. Algebraic names

- File: column 0 is `a`, column 11 is `l`.
- Rank: `rank = 12 - row`, so row 11 is rank 1 and row 0 is rank 12.
- Name: `file + rank`, lowercase, no separators.

| Square | Row | Col | Index | Playable |
|---|---|---|---|---|
| `a1` | 11 | 0 | 132 | No (light) |
| `l1` | 11 | 11 | 143 | Yes (dark, bottom-right) |
| `a12` | 0 | 0 | 0 | Yes (dark, top-left) |
| `l12` | 0 | 11 | 11 | No (light) |
| `f7` | 5 | 5 | 65 | Yes (centre) |

`a1` is ivory's left back corner and is **not** playable. The playable ivory back corner is `l1`.

## 3. Playable squares

Only dark squares are used (R1). With this orientation the dark squares are those where:

```
(row + col) % 2 === 0
```

Equivalently, in algebraic terms, a square is playable when its file index and rank have the same parity (`(col - rank) % 2 === 0`). Example: `l1` is file 11 (odd) and rank 1 (odd), so it is playable; `a1` is file 0 (even) and rank 1 (odd), so it is not.

There are 72 playable squares in total, 6 per row: **30 strictly above** the main diagonal, **30 strictly below**, and **12 on the main diagonal itself** (all 12 diagonal squares are dark and therefore playable). `l1`, `k2`, ... `a12` are all playable.

## 4. Directions

| Meaning | Row delta | Col delta |
|---|---|---|
| Ivory forward | -1 | ±1 |
| Ebony forward | +1 | ±1 |
| Backward | opposite of forward | ±1 |

- A man steps only forward; the movegen reads `rules.pieces.menMoveBackwards`.
- A man captures on all four diagonals because `rules.pieces.menCaptureBackwards` is true.
- Kings use all four diagonals in both directions.
- Off-board is detected by row or column outside `0..11`; a diagonal step is legal only if the destination is on the board and playable.

## 5. Piece codes

| Code | Value |
|---|---|
| empty | 0 |
| ivory man | 1 |
| ivory king | 2 |
| ebony man | 3 |
| ebony king | 4 |

## 6. Starting layout

- Ebony: rows 0-4.
- Ivory: rows 7-11.
- Rows 5 and 6 are empty.
- Only playable squares are occupied, giving 30 pieces per player and 60 in total.

## 7. Rules for future code

1. Never write `row * 12 + col` outside the geometry helper, and never write the number 12 for the board size. Read `rules.board.size`.
2. Never derive a square name by hand. Use `geometry.name` and `geometry.parse`.
3. The UI maps pixel position to `(row, col)`, then calls `geometry.index(row, col)`; it does not build indices itself.
4. Tests assert both the geometric facts and the algebraic names, so a future orientation change cannot pass silently.

The implementation is `src/core/board.ts`; its doc comments repeat the parity and naming rules above.
