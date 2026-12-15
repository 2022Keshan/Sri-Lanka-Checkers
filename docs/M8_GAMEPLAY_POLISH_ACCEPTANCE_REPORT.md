# M8 gameplay polish acceptance report

15 December 2026 | Offline Sri Lanka Checkers | Device review pending

## Starting point

The user confirmed M7-R1 acceptance. Local develop and the remote develop ref both resolved to fb58525 before implementation. The baseline passed 583 tests in 45 suites. Existing tsconfig.json changes and the untracked .openbot directory were left outside this work. The engine, approved rules, serialization, four AI levels, package files, main and CI configuration are unchanged.

## Using assistance

Press the lightbulb on a human turn in either mode. A star identifies the suggested piece and numbered badges give the landing order. The message line spells out the coordinates, including repeated landings. The suggestion never selects a piece or commits a move. The player can choose another legal turn. A new selection clears the recommendation.

The hint hook runs the existing Hard search locally with a ceiling of 850 ms, 2,500 nodes and four normal plies plus a capture extension. It yields cooperatively. One engine operation can overshoot the timer. The engine owns the legal list, including compulsory captures and flying kings. The control disables during analysis, chains, computer turns, dialogs, loss of focus, backgrounding and endings. Session changes invalidate the request and discard stale responses. A failed search clears the busy state.

## Motion and feedback

GameBoard compares consecutive presentation snapshots. A committed ply or a new partial landing produces a single travel descriptor. The board hides the destination sprite during travel while retaining its accessibility description. TravelLayer uses native-driver translations on the existing 12 by 12 grid. Duration ranges from 145 to 235 ms by diagonal distance. The computer retains its 280 ms staged jump cadence. Human jumps follow individual taps. Rapid new inputs replace a pending effect. Navigation, Undo, Restart or disabling motion clears the overlay. Animation completion has no authority to change a position.

Pending captures remain on the board until the engine commits the whole move. Removed pieces fade and confirmed promotions reveal a crown with a gold glow. A timer restores the static presentation if an animation callback fails to arrive. The original sound dispatcher handles move, capture, promotion and result cues. A winning human or local player receives a short gold highlight. A computer win offers a retry. Draw text remains engine-specific.

## Settings and accessibility

| Preference | Default | Effect |
|---|---|---|
| Sound | On | Existing offline sounds and toolbar switch |
| Haptic feedback | Off | Built-in Android vibration only |
| Move animations | On | Movement, fading, promotion glow and win highlight |
| Hints | On | Enables suggestions on eligible human turns |
| Reduced motion | Off | Suppresses decorative motion when on. System reduction always takes priority. |

The existing version 1 settings reader supplies missing defaults independently of sound and names. Reset keeps the active match. Disabling motion retains static chain steps and the normal AI thinking interval.

The user selected built-in vibration only. No packages were added. app.json declares android.permission.VIBRATE for standalone Android builds. Short Android pulses request 9 ms for selection or a move, 14 ms for invalid input, 23 ms for capture and 38 ms for promotion or victory. A combined event uses one pulse with priority for success. Intermediate computer jumps have their own cue. Unsupported devices skip feedback. The fixed iOS vibration is unsuitable for brief pulses, so iOS receives no vibration. Actual intensity and availability depend on hardware and OS settings.

The six-button toolbar uses 44 dp controls with wrapping and keeps the original board size. A hollow origin, framed destination, C badge for computer moves, selection ring, destination dot, capture ring and numbered hint labels complement colour. Winner details include the local name and colour. Long panel names retain single-line truncation. Result actions remain individually accessible.

## Performance and limitations

A starting position previously requested legal moves separately for 30 pieces to mark selectable origins. The new code makes one full engine query for that list, deduplicates origins and preserves their order. A call-count test checks one query and six origins. GameBoard is memoized so unchanged board props can skip work during analysis. The motion overlay stores coordinates and removed piece codes, with no new game history. Automated timing is not a frame-rate measurement. Board cells on phones can still be smaller than standard control targets. Sub-second hints, vibration quality, actual frame pacing and accessibility with screen readers need device review.

## Local validation

RESULTS

## Expo Go acceptance

Run `npx expo start --clear`, open the project in Expo Go and allow the bundle to load.

1. Start Local Multiplayer with long names. Check panel readability, 12 rows and columns, and one smooth ordinary move without a duplicate piece.
2. Move a flying king across several squares and verify the exact landing.
3. Capture one opponent and check the fade, sound and final piece count.
4. Follow a multi-capture manually and against the computer. Check order, blocking, pending victims and one completed turn.
5. Promote on the final landing. Check crown reveal, gold glow, promotion sound and optional pulse.
6. Ask for hints on ordinary, compulsory capture and flying-king turns. Check that nothing moves automatically.
7. Compare the star, numbered landings, coordinate line and last-move markers. Verify labels with a screen reader.
8. During analysis try a move, Undo, Restart, Rules, Menu and backgrounding. Check that stale advice never returns.
9. Toggle Android vibration and compare selection, capture, invalid input and victory. Unsupported devices should remain playable.
10. Toggle sound separately from vibration and verify both after relaunch.
11. Turn animations off and repeat a chain. Disable hints and verify the button is unavailable.
12. Test app and system reduced motion separately. Confirm movement and celebration effects stay off.
13. Check a named local win, human win, computer win and both draw explanations. Try Play Again and Main Menu.
14. On Expert, check responsiveness while thinking. Verify hints are locked and no late reply follows Undo or Restart.
15. Resume saved matches, including an interrupted computer turn. Reset preferences and confirm the match survives.
16. Check local turn handoff and single-turn Undo.
17. Play against all four levels. Check Ivory, Ebony and Random, computer opening and paired Undo.
18. After loading, disconnect the network. Verify hints, sounds, computer turns and local saving.

No physical phone, iOS build or remote CI measurements are included. M8 awaits user acceptance.
