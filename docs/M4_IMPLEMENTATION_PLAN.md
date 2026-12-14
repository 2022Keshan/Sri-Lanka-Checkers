# M4 Implementation Plan — Visual Board and Gameplay Interface

Status: **M4.1, M4.1-R1 and M4.1-R2 approved on the user's physical Android device; M4.2 closed on 2026-12-14; M4.3 pieces implemented and awaiting approval.**
Scope of this authorisation: **R2 acceptance, M4.2 verification and M4.3 only.** M4.4 and later remain unauthorised.

The engine (`src/core`) is frozen at rule set v1.0.0 and is the only source of
game rules. M4 adds presentation and interaction around it, never inside it.

---

## 1. Objectives

| # | Objective |
|---|---|
| 1 | A premium, recognisably Sri Lankan board game, not a generic checkers clone |
| 2 | The board dominates the screen; chrome stays quiet |
| 3 | Correct 12 x 12 rendering from engine data on every supported screen size |
| 4 | A single design-token system; no styling values scattered across components |
| 5 | Strict engine/presentation separation: the UI never decides a rule |
| 6 | Accessible controls, labels and parity between men and kings |
| 7 | A prototype that can be reviewed on the user's own phone through Expo Go |

Non-goals for M4: AI, online play, accounts, sound, themes, cloud saves. One
approved rule set per build.

---

## 2. Proposed visual identity

### 2.1 Palette

| Token | Value | Use |
|---|---|---|
| `colors.background` | `#0A1712` | Screen background, deep forest |
| `colors.backgroundDeep` | `#06100C` | Status bar and deepest wells |
| `colors.surface` | `#11221A` | Player panels, cards |
| `colors.surfaceRaised` | `#172C22` | Active panel, primary button |
| `colors.border` | `#27402F` | Hairlines and card edges |
| `colors.text` | `#F4EEE0` | Primary text, warm ivory |
| `colors.textMuted` | `#93A79A` | Secondary text |
| `colors.accent` | `#C9A25A` | Bronze accent: wordmark kicker, active turn, crown |
| `colors.accentMuted` | `#5A4726` | Active badge fill |
| `board.dark` | `#4C6F55` | Playable squares, muted green |
| `board.light` | `#E7DCC3` | Non-playable squares, warm cream |
| `board.frame` | `#1E3327` | Board frame |
| `board.frameEdge` | `#3B573F` | Frame edge and selection outline |
| `piece.ivoryBody` | `#F6EEDA` | Ivory piece body |
| `piece.ivoryRim` | `#C9BB9C` | Ivory piece rim |
| `piece.ebonyBody` | `#211F1C` | Ebony piece body |
| `piece.ebonyRim` | `#0C0B0A` | Ebony piece rim |
| `piece.crown` | `#C9A25A` | King crown and detail |

### 2.2 Typography

| Role | Size | Face | Use |
|---|---:|---|---|
| Display | 32 | Platform serif (`Georgia` / `serif`) | Wordmark |
| Heading | 20 | Platform serif | Player names |
| Body | 15 | Platform sans | Controls |
| Label | 13 | Platform sans, 600 | Buttons |
| Caption | 12 | Platform sans | Material counts |
| Micro | 10 | Platform sans, 700, tracked | Kickers, notes |

The serif display face is the heritage voice; all small text stays on the
platform sans face for legibility at 10–12 dp.

### 2.3 Pieces

- Drawn with layered native `View`s only: no image assets, no SVG or gradient
  library, so pieces stay crisp at every cell size and cost almost nothing.
- Ivory and ebony differ in body, rim and inner highlight, so the sides are
  distinguishable by more than hue.
- A king gets a double rim, a bronze ring and a three-point crown. The crown is
  dropped below 26 dp and the double rim carries the meaning at small sizes.
- A man carries a single soft centre highlight.

### 2.4 Composition

- Board centred, square, framed in deep green with a thin bronze-green edge and
  a restrained drop shadow.
- One active player card at a time carries the raised surface and bronze border;
  the other stays flat.
- Controls are a single row of four equal, 44 dp-high targets.
- No decorative borders, gradients or stock illustrations compete with the board.

This direction is a **proposal**. It becomes the permanent theme only after the
user's visual approval.

---

## 3. UI architecture

```
app/                     Expo Router routes; navigation only
 ├─ index.tsx            home route, wires "open prototype"
 └─ game.tsx             gameplay route, builds initial engine state
src/ui/
 ├─ screens/             full screens: HomeScreen, GameScreen
 ├─ components/          reusable presentational pieces
 │   ├─ GameHeader.tsx
 │   ├─ PlayerPanel.tsx
 │   ├─ GameBoard.tsx
 │   ├─ BoardSquare.tsx
 │   ├─ Piece.tsx
 │   ├─ GameControls.tsx
 │   └─ PieceShowcase.tsx
 ├─ viewModel.ts         display-only derivation from a GameState
 └─ __tests__/           React Native Testing Library suites
src/theme/index.ts       design tokens (colour, space, type, elevation)
src/state/               future Zustand game controller (M4.2+)
src/core/                frozen engine; sole owner of rules
```

Dependencies point one way: `app → state → ui → theme`, with `core` importing
nothing from the app. A screen may read engine data (`createInitialState`,
`createGeometry`, `GameState`) but must not generate moves, decide legality,
detect endings or touch history.

### 3.1 M4.1 design tokens

`src/theme/index.ts` exports `colors`, `board`, `piece`, `spacing`, `radius`,
`typography`, `fonts`, `border`, `elevation`, `layout` and an aggregate `theme`.
Every component reads from these; the only remaining literals are computed
geometry (a cell size, a radius derived from a diameter).

---

## 4. Component responsibilities

| Component | Responsibility | Must never |
|---|---|---|
| `GameHeader` | Wordmark, back and rules entry points, prototype marker | Navigate by itself |
| `PlayerPanel` | Side indicator, remaining material, captured count, turn state | Count material or decide the turn |
| `GameBoard` | Paint 144 squares from a board and `BoardGeometry` | Build indices, pick colours by rule, generate moves |
| `BoardSquare` | Paint one cell and one piece; expose highlight states | Decide which highlight applies |
| `Piece` | Paint ivory/ebony man or king at a given diameter | Know about squares or turns |
| `GameControls` | Render four controls; disable any without a handler | Pretend a feature exists |
| `PieceShowcase` | Design reference for all four piece appearances | Affect play |
| `GameScreen` | Compose the layout, own board sizing | Apply a rule or mutate state |
| `viewModel` | Turn `GameState` into panel numbers and geometry | Decide legality or endings |
| `src/state` (M4.2+) | Hold game, selection, undo stack; call the engine | Re-implement move rules |

### 4.1 Visual states the architecture must eventually carry

Default square, light square, occupied square, selected piece, selectable piece,
legal destination, compulsory-capture piece, capture destination, active chain
piece, captured-awaiting-removal, previous move origin/destination, promoted
king, active player, inactive player, finished game.

M4.1 defines the `SquareHighlight` union (`selected`, `legal-destination`,
`capture-destination`, `last-move`) and implements their rendering. A controller
will supply the map in M4.5; the highlight itself is never computed by a
component.

---

## 5. Screen layouts

### 5.1 Gameplay (portrait, primary)

```
┌──────────────────────────────┐
│ Back        SRI LANKA        │  header, 44 dp targets
│            Checkers          │
│      visual prototype · M4.1 │
├──────────────────────────────┤
│ (●) Ebony    30 · 0  [WAIT]  │  player panel
├──────────────────────────────┤
│ ┌──────────────────────────┐ │
│ │ 12 × 12 board, square    │ │  board slot: flex, measured
│ │ pieces from the engine   │ │
│ └──────────────────────────┘ │
├──────────────────────────────┤
│ (○) Ivory    30 · 0  [MOVE]  │  player panel
├──────────────────────────────┤
│ piece set preview            │  design reference
├──────────────────────────────┤
│ [Undo][Restart][Rules][Menu] │  controls, 44 dp
│ prototype note               │
├──────────────────────────────┤
│ 12 × 12 board · 30 · 30      │
└──────────────────────────────┘
```

### 5.2 Home (entry)

Title, approved-rules badge, primary **Open board prototype** button, disabled
**New Game** placeholder, short hint. The button is enabled only when the route
injects navigation, so an isolated screen can never silently do nothing.

---

## 6. Responsive design strategy

- The board slot fills the space left by fixed-height chrome and reports its
  measured size; the cell is `floor(min(width, height) / 12)` and the board is
  `cell × 12`, so it stays square by construction.
- Before measurement, a window-based estimate renders the first frame, then the
  measured value replaces it. No hard-coded pixel board size.
- Content lives in a vertical `ScrollView`; there is never horizontal scroll.
- Safe areas come from `react-native-safe-area-context` on the top and bottom
  edges only.
- Non-board controls are at least 44 dp tall (`layout.minTouchTarget`).
- `layout.boardMaxWidth` caps the board on tablets so cells do not become
  comically large.
- A 12 x 12 board means small cells on phones; pieces scale to 78% of the cell
  and must remain readable at roughly 20 dp.

### 6.1 Landscape (deferred)

Planned for M4.6: place the board on the left and stack the two player panels
and controls in a right-hand column when `width > height`, using the same
components and tokens. No layout code is written for it now; `app.json` remains
portrait-locked until then.

---

## 7. Accessibility strategy

| Requirement | Approach |
|---|---|
| Contrast | Cream pieces on muted green, dark ebony with a light rim, ivory text on forest |
| Not colour alone | Kings add a double rim and crown; active panel adds border, badge text and a dot |
| Labels | Each square announces name, square shade, occupant and highlight, e.g. "l1, dark square, ivory king" |
| Board context | The board announces "12 by 12 checkers board, ivory at the bottom" |
| Panels | One label per panel: name, remaining, captured, turn state |
| Controls | Real `Pressable`s with `accessibilityRole="button"` and `accessibilityState.disabled` |
| Type | Minimum 10 dp only for tracked kickers; body copy is 13–15 dp |
| Motion | No animation in M4.1; future motion will honour the OS reduce-motion setting |

`accessible` squares use `accessibilityRole="image"`, which reads the full
description without implying a tap action before selection exists.

---

## 8. Engine integration boundaries

| Allowed in UI | Forbidden in UI |
|---|---|
| `createInitialState`, `createGeometry`, `createInitialBoard` | `generateMoves`, `legalMoves`, `hasCaptureAvailable` outside the controller |
| Reading `state.board`, `state.turn`, `state.captured`, `state.status` | Computing legal destinations, chains, promotion or endings |
| Counting pieces for display | Deciding a winner or a draw |
| Reading `RULE_SET_VERSION`, `DEFAULT_RULES.board.size` | Writing rule values or mutating engine state |

`viewModel.buildBoardViewModel` is the only derivation added in M4.1. It counts
material for the panels and exposes geometry; it never inspects moves.

The game route creates the initial state once per render from
`createInitialState(DEFAULT_RULES)`. No position is hard-coded in the UI.

---

## 9. Sub-milestone scope and acceptance criteria

| # | Scope | Acceptance criteria |
|---|---|---|
| M4.1 | UI architecture, design system, visual prototype | Tokens exist and are used everywhere; 144-square board from the engine; both player panels; piece preview including kings; disabled controls labelled; Expo Go instructions; UI tests pass |
| M4.2 | Responsive 12 x 12 board rendering | **Complete and closed 2026-12-14.** Production `GameBoard` accepts any engine position, reports square taps, supports read-only and disabled modes, and exposes visual-state props; frame-aware sizing on 320–1024 dp; no clipping or horizontal scroll; contract and orientation documented; evidence in section 16 |
| M4.3 | Pieces, kings and visual states | **Implemented 2026-12-14.** All four pieces render at real cell sizes from engine codes; king distinct at small size by crown shape; proportions, centring and crown fit verified from 14 to 46 dp; externally supplied `faded` state; enemy/empty states driven by engine data |
| M4.4 | Player panels, turn indicators, layout | Turn follows `state.turn`; counts follow engine state; layout holds on small and large screens |
| M4.5 | Selection, legal-destination and capture highlighting | Tap selects; destinations come only from the engine; compulsory captures and chains highlighted; illegal taps rejected |
| M4.6 | Responsive behaviour, accessibility, refinement | Landscape path implemented or explicitly deferred; screen-reader pass; contrast and touch targets verified; reduced motion respected |
| M4.7 | Device verification and M4 acceptance | Full game played on the user's Android phone without a crash; illegal moves impossible through the UI; results recorded |

M4.1, M4.1-R1 and M4.1-R2 are approved. M4.2 is closed and M4.3 is
implemented; each later step needs explicit approval.

---

## 10. Testing strategy

| Layer | Tool | M4.1 coverage |
|---|---|---|
| Engine | Jest, node environment | Unchanged: 247 tests must keep passing |
| Pure UI helpers | Jest, jest-expo | `buildBoardViewModel` material, geometry, first turn |
| Components | RNTL | Piece man/king, 144 cells, 72/72 squares, engine-sourced pieces, empty middle rows, panel states, disabled controls, header and footer |
| Screens | RNTL | Full prototype: header, panels, board, controls, summary |
| Device | Expo Go | Manual, recorded per milestone; never claimed before it happens |

Assertions read the engine (`createInitialState(DEFAULT_RULES)`), so the tests
prove the UI follows the engine rather than a fixture copied into the UI.
UI tests live only under `src/ui/**/__tests__` because the UI Jest project
matches that path.

---

## 11. Device verification procedure

1. `npm ci` then `npm start` in the repository root.
2. Open Expo Go on the Android phone and scan the QR code (same Wi-Fi).
3. If the LAN connection fails, run `npx expo start --tunnel` and scan again.
4. On the home screen, tap **Open board prototype**.
5. Check: header, both panels, 144-cell board, 30 + 30 men, ivory active,
   controls disabled with the prototype note.
6. Rotate if needed, and note clipping, spacing or contrast problems.
7. Record device model, Android version and screenshots in the milestone report.

Tunnel use is the only approved fallback; no extra tunnel package is installed
without approval.

---

## 12. Risks and limitations

| Risk | Impact | Mitigation |
|---|---|---|
| 12 x 12 cells are small on phones | Pieces hard to read/tap | Measure the slot, scale pieces to the cell, keep panels compact; M4.5 revisit touch accuracy |
| Board slot measured after first paint | One-frame size jump | Window-based estimate for the first frame, then measured value |
| ScrollView page scrolls on very short screens | Board not fully visible with everything | Board sits above the controls; later steps can move the showcase off-screen |
| Custom serif differs per platform | Wordmark changes between Android/iOS | Platform-selected families, text-based identity, no image dependency |
| Design not yet approved | Rework after review | Tokens centralise the palette; theme is one file |
| UI drifting into rule logic | Wrong product | Only engine data helpers imported; review gate per sub-milestone |
| Prototype mistaken for finished game | User confusion | Persistent "visual prototype" marker, disabled controls, prototype note |

Known M4.1 limitations: no selection, movement, capture highlighting, undo,
restart, rules screen, sound, animation, persistence, or landscape layout. The
board is static and always shows the engine's initial position.

---

## 13. M4.1-R1 corrections (physical-device feedback)

The prototype was opened on the user's Android phone through Expo Go. The colour
direction was accepted; label clipping and excess vertical space were not.

### 13.1 Root causes

| Symptom | Cause |
|---|---|
| `Und`, `Resta`, `Rule`, `Men` | Four equal columns gave each control ~60–66 dp on a 320–360 dp phone. Single words cannot wrap, so Android clipped the tail once font scaling widened the text |
| `WAITIN`, `TO` | The status pill shared the row with the identity block without a shrink policy; the label wrapped and the second line was clipped |
| `SRI` | 64 dp side slots plus a third header line left the brand column too narrow; `SRI LANKA` wrapped and lost its second line |
| Worse than expected | Letter spacing on 10 dp uppercase labels widened every glyph run |

Font scaling was not disabled. Compact chrome is bounded at 1.4× and given
enough room for complete words.

### 13.2 Corrections

| Area | Change |
|---|---|
| Controls | Two-column grid, 47% basis, 44 dp minimum height, single-line labels |
| Panels | Content-sized status pill (`YOUR TURN` / `WAITING`), shrinkable name block, bronze active border retained |
| Header | 44 dp back and rules targets, drawn chevron and `?`, 26 dp wordmark, no third line, no-wrap branding |
| Prototype marker | Moved to the screen footer |
| Ebony piece | Body `#24211D`, rim `#4A443B`, highlight `#5F574B`; shape and crown unchanged |
| Home | Top-aligned scroll layout, 44 dp wordmark, bronze rule, 52 dp primary action, pinned footer |
| Board | Unchanged: geometry, counts, colours, frame, orientation |
| Showcase | Retained; development-only, removed from the gameplay screen in M4.3 |

### 13.3 Responsive reference points

| Viewport | Board side | Cell |
|---|---:|---:|
| 320 × 640 | 276 dp | 23 dp |
| 360 × 740 | 312 dp | 26 dp |
| 390 × 844 | 348 dp | 29 dp |
| 412 × 915 | 360 dp | 30 dp |
| 480 × 800 | 396 dp | 33 dp |
| 768 × 1024 | 504 dp | 42 dp |
| 640 × 420 | 204 dp | 17 dp |

The automated checks assert these computed sizes and the presence of complete
labels at each width. They are a component contract, not proof against
pixel-level clipping; the device pass remains the authority. A browser
simulation was not possible because `react-native-web` is not installed and no
dependency may be added without approval.

### 13.4 Device-only observation

The circular gear overlay in the screenshots is Expo Go's floating
development-menu button, not application UI. Nothing device-level was modified.

### 13.5 Acceptance for R1

R1 is accepted only when, on the user's phone, every control and status label is
complete, the header is compact with no overlap, the home screen has no large
empty band, and the board still shows 144 cells with 30 pieces per side.

**Result:** accepted on the user's physical Android device. M4.2 was authorised
next.

---

## 14. M4.2 production board

Status: **complete, closed 2026-12-14.** Evidence in section 16.

### 14.1 Component contract

`GameBoard` (`src/ui/components/GameBoard.tsx`) is the production renderer.

| Prop | Type | Purpose |
|---|---|---|
| `board` | `readonly PieceCode[]` | Any valid engine position, row-major; never built by the UI |
| `geometry` | `BoardGeometry` | Engine geometry; all indexing and naming come from here |
| `cellSize` | `number` | Whole logical pixels per cell, from `computeBoardMetrics` |
| `highlights` | `Record<number, SquareHighlight>` | Optional per-square visual states keyed by engine index |
| `onSquarePress` | `(square: Square) => void` | Optional tap reporter; receives the engine index |
| `disabled` | `boolean` | Inactive board; paints normally, accepts no taps |
| `readOnly` | `boolean` | Display-only board; paints normally, accepts no taps |

`BoardSquare` supports `SquareHighlight` values: `none`, `selected`,
`selectable`, `legal-destination`, `capture-destination`,
`compulsory-capture`, `capture-chain`, `pending-removal`, `previous-origin`,
`previous-destination` and the legacy `last-move`. The board paints whatever it
is given and never decides which state applies.

`src/ui/boardLayout.ts` exports `computeBoardMetrics` and
`BOARD_FRAME_INSET`. The screen passes the measured slot; the helper subtracts
the frame, caps the side at `layout.boardMaxWidth` (560 dp) and floors to a whole
cell size. Grid side is `cellSize × 12`, so the last row and column always meet
the frame.

### 14.2 Coordinate mapping

Exactly one engine index per rendered square. Names come from
`geometry.name(index)`; playability from `geometry.isPlayable(index)`.

| Coordinate | Index | Playable |
|---|---:|---|
| `a12` | 0 | yes |
| `l12` | 11 | no |
| `a1` | 132 | no |
| `l1` | 143 | yes |
| `f7` | 65 | yes |

### 14.3 Square-press behaviour

- Playable square + interactive board: calls `onSquarePress(index)`.
- Light square: no handler is attached.
- `disabled` or `readOnly`: no handler is attached.
- The board never moves a piece, selects, promotes, changes turn or validates a
  move on press.
- The prototype passes `readOnly`; tapping does nothing visible.

### 14.4 Accessibility

Each square label includes coordinate, shade, occupant and supplied state, for
example `f7, dark square, empty, legal destination` or
`l1, dark square, ivory king`. Read-only and disabled boards append the mode.
The board container is not an accessibility group (`accessible={false}`), so
squares remain individually reachable. The visible footer summary carries the
board size and material counts.

Known limitation: 12 × 12 cells are 23–46 dp on common phones and tablets,
below the 44 dp touch-target guideline. Fixing that needs scrolling, zoom or a
different board presentation, none of which is authorised in M4.2.

### 14.5 Rendering and boundaries

Static squares render as plain `View`s; only playable squares on an interactive
board are `Pressable`s. `BoardSquare` and `Piece` are memoised; keys are the
engine square index. The supplied board is never mutated. No canvas, SVG, Skia
or gesture library was added.

The board imports only `colorOf`, `isKing`, piece types and geometry helpers
from `@core`. It does not import move generation, legality, status, apply, undo
or serialization. `src/core`, the public API, the rule set and the serialization
schema are untouched.

### 14.6 Testing

Six board suites plus a layout suite cover 144 cells, 72/72 squares, reference
coordinates, empty/midgame/endgame/terminal positions, men and kings, tap
indices, light-square and mode suppression, board immutability, all visual
states, accessibility labels, phone and tablet sizing and layout changes.



---

## 15. M4.1-R2 wooden identity acceptance

The R2 wooden theme was reviewed on the user's physical Android phone and
approved on 2026-12-14 as the working visual identity. Accepted elements:
traditional wooden board, wooden frame, ivory and ebony pieces, original
application emblem, deep green background, wooden gameplay controls, player
information panels, text readability, board orientation and the 12 x 12 starting
arrangement.

The palette, procedural textures, frame, pieces and emblem are now frozen. R2
technical validation is recorded in section 17.

Deferred, not implemented in this cycle, into the M4.6 backlog in section 18:
more realistic natural wood grain, three-dimensional piece appearance, stronger
Ebony contrast against dark squares, clearer Ivory king crown, removal of
horizontal background bands, subtle directional lighting and shadows, maximum
practical board size, removal of the development-only piece showcase and removal
of prototype messaging from the final application.

---

## 16. M4.2 completion evidence

M4.2 is **complete and closed on 2026-12-14**. It was re-audited against the
board requirements instead of the test count:

| Requirement | Evidence |
|---|---|
| Reusable production board | `GameBoard` is the only board renderer in the gameplay screen |
| Arbitrary engine positions | Empty, starting, middlegame, endgame, terminal and sparse boards render |
| Men and kings | All four engine codes render; crowns asserted |
| Coordinate mapping | `a12`, `l12`, `a1`, `l1` and `f7` asserted by label and tap index |
| Responsive sizing | Cell size derived from the measured slot; 17 to 46 dp cells asserted |
| Square-press callbacks | Playable squares report their engine index |
| Non-playable protection | Light squares receive no handler |
| Disabled and read-only | Both paint normally and suppress taps |
| External visual states | Eleven `SquareHighlight` values painted, never derived |
| Accessible descriptions | Coordinate, shade, occupant, state and mode announced |
| No engine mutation | Positions unchanged after render and taps |
| Wooden theme preserved | R2 tokens and textures unchanged |
| Automated tests | 34 suites, 399 tests passing |

---

## 17. M4.3 production pieces

Status: **implemented 2026-12-14, awaiting technical and Expo Go approval.**
M4.4 remains closed.

The R2 pieces already satisfied most of the milestone: all four types render from
engine piece codes, a king is distinguishable by crown shape at small sizes, and
squares describe pieces for assistive technology. M4.3 therefore refined rather
than redesigned them.

### 17.1 Piece geometry contract

`src/ui/pieceLayout.ts` is the single source of piece arithmetic:

| Export | Purpose |
|---|---|
| `computePieceMetrics(diameter)` | Rim, both engraved rings, core, crown bar, crown points, crown offset and edge highlight, in whole pixels with minimum sizes |
| `pieceDiameterForCell(cellSize, scale?)` | Body diameter from the cell and `layout.pieceScale`, capped inside the cell |
| `PIECE_MIN_DIAMETER` | Smallest painted body, so a degenerate size cannot vanish |
| `PIECE_RING_MIN_DIAMETER` | Engraving is hidden below 14 dp, where it would read as a smudge |
| `CROWN_MAX_OFFSET` | Upper bound on how far the crown rises above centre |

`Piece` consumes the helper; `BoardSquare` takes the diameter from
`pieceDiameterForCell`. The crown points are narrowed so three points always fit
within the crown bar, which previously overhung by one pixel on the smallest
cells. Body colours, shape, layering and the approved look are unchanged.

### 17.2 Piece contract

| Prop | Purpose |
|---|---|
| `color` | `ivory` or `ebony`, from the engine piece code |
| `king` | Crown and inner gold ring; men stay plain |
| `size` | Body diameter in logical pixels |
| `faded` | Externally supplied state for a piece awaiting removal; still painted, dimmed to 0.55 opacity |

The piece itself stays non-accessible (`accessible={false}`); its enclosing
square owns the announcement (`a12, dark square, ebony king`).

### 17.3 Boundaries and tests

The piece layer imports only `@core` types and classification helpers
(`colorOf`, `isKing`) through `BoardSquare`; it never touches move generation,
status, apply, undo or serialization. Pieces are memoised, keys remain engine
indices and the board stays a pure renderer.

New tests: 12 pure geometry tests, 19 net new piece tests (four existing tests
replaced by 23) and 6 board-level piece tests. They assert the four types, real
cell sizes from 17 to 46 dp, centring, whole-pixel proportions, crown fit,
engraving threshold, faded state, minimum size and engine-board immutability.

### 17.4 Validation (actual, 2026-12-14)

| Check | Result |
|---|---|
| `npm ci` | Pass; 1,277 packages |
| `npm run typecheck` | Pass, 0 errors |
| `npm run lint` | Pass, 0 problems |
| `npm test -- --ci` | 34 suites, 399 tests pass |
| Coverage | Repository 98.04% statements, 95% branches, 98.42% functions, 98.13% lines; `src/ui` and `src/theme` 100% |
| `npx expo-doctor` | 19/20, known six-package SDK drift only |
| `npx expo export --platform android` | Pass, 2.5 MB Hermes bundle, 1,150 modules |

Test count moved from 362 to 399 (+37); explanation in `docs/PROGRESS.md`.

### 17.5 Remaining limitations

- Cells stay 23 to 46 dp on common phones, below the 44 dp touch-target
  guideline. Fixing it needs a different presentation, not authorised here.
- M4.3 has not been checked on a physical device yet.
- No production controller supplies piece or square states yet.
- `PieceShowcase` remains development-only until the M4.6 polish pass.

---

## 18. M4.6 visual-refinement backlog

Recorded after the R2 device review. None of these is implemented in this cycle.

| # | Item |
|---:|---|
| 1 | More realistic natural wood-grain textures |
| 2 | Improved three-dimensional piece appearance |
| 3 | Stronger Ebony piece contrast against dark wooden squares |
| 4 | Clearer Ivory king crown |
| 5 | Removal of visible horizontal background bands |
| 6 | Subtle directional lighting and shadows |
| 7 | Maximum practical board size |
| 8 | Removal of the development-only piece showcase from the production gameplay screen |
| 9 | Removal of technical prototype messaging from the final application |

---

## 19. M5 consolidation of M4.4 to M4.7

By user direction on 2026-12-14, the remaining essential M4 requirements were
consolidated into M5, "Fully Playable Offline Two-Player Game". M4 is therefore
closed at M4.3; M4.4 to M4.7 no longer run as separate UI milestones.

| Former M4 scope | Where it shipped |
|---|---|
| M4.4 player panels, turn indicators, layout | M5 live panels, turn badges, compact board-first layout |
| M4.5 selection, destinations, compulsory capture, chains | M5 gameplay session and highlight map |
| M4.6 responsive/accessibility refinement | Essential refinements only; decorative backlog below stays deferred |
| M4.7 device verification and acceptance | M5 physical-device acceptance checklist |

**Removed from the gameplay screen in M5:** the piece set preview, the visual
prototype tag, the R2 label, the technical board-summary footer, the "controls
unlock later" note and the disabled development controls. The `PieceShowcase`
component and its tests remain internally as a design reference but are no
longer mounted by the app; deleting the component stays in the deferred backlog
(item 8 above).

The next milestone after M5 is M6, "Polish and persistence", in which the M4.6
backlog above may be scheduled. See `docs/M5_OFFLINE_GAMEPLAY_ACCEPTANCE_REPORT.md`.
