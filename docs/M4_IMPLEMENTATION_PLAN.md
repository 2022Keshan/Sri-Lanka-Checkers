# M4 Implementation Plan — Visual Board and Gameplay Interface

Status: **M4.1 implemented 2026-12-13; M4.1-R1 physical-device visual corrections implemented, awaiting final device approval.**
Scope of this authorisation: **M4.1 only.** M4.2 and later remain unauthorised.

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
| M4.2 | Responsive 12 x 12 board rendering | Production `GameBoard` with measured sizing on 360 dp phone and tablet; no clipping or horizontal scroll; orientation documented |
| M4.3 | Pieces, kings and visual states | All four pieces render at real cell sizes; king distinct at small size; occupied/empty states driven by engine data |
| M4.4 | Player panels, turn indicators, layout | Turn follows `state.turn`; counts follow engine state; layout holds on small and large screens |
| M4.5 | Selection, legal-destination and capture highlighting | Tap selects; destinations come only from the engine; compulsory captures and chains highlighted; illegal taps rejected |
| M4.6 | Responsive behaviour, accessibility, refinement | Landscape path implemented or explicitly deferred; screen-reader pass; contrast and touch targets verified; reduced motion respected |
| M4.7 | Device verification and M4 acceptance | Full game played on the user's Android phone without a crash; illegal moves impossible through the UI; results recorded |

Only M4.1 is authorised now. Each later step needs explicit approval.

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

