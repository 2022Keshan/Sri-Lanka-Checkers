# Standalone Android acceptance | All checks pending

Record tester, date, device, Android version, RAM, navigation mode, build hash, package ID, version and signing certificate fingerprint. Mark each line pass, fail or blocked with evidence and reproduction steps. Use disposable test saves only. Do not collect personal names or unredacted device logs.

## Install and start
- [ ] Follow the [build guide](ANDROID_BUILD_GUIDE.md). Verify app identity, certificate, target, release mode, permissions and clean install.
- [ ] Stop Metro, disconnect USB, disable Wi-Fi and cellular. Launch from the icon without Expo Go. Inspect adaptive icon masks, splash, cold startup and restart.
- [ ] Repeat five cold launches. Record median and worst time to usable Home and board. Note crashes or unexpected prompts. Check same-signer update preserves data.
- [ ] Verify 64-bit and 16 KB page support on compatible hardware or a separate 16 KB test environment. Check final signed Play splits before rollout.

## Gameplay and controls
- [ ] Play Local Multiplayer and all four computer levels. Check Ivory, Ebony and Random, including computer opening.
- [ ] Verify 12 by 12 board, 30 per side, compulsory and backward captures, multiple landings, flying kings, promotion, blocked victory, elimination and both draw reasons.
- [ ] Check Undo policy for each mode, Restart, Play Again, result screen and menu. Confirm cancellations cannot cause late computer moves.
- [ ] Test hints, interrupted hints, movement and capture effects, audio, mute, vibration, app and system reduced motion. Check Expert input responsiveness on a lower-end device.
- [ ] Check small phone, large font, long names, keyboard, status and navigation bars, display cutout, touch targets, rotation handling, gesture navigation and hardware Back on every screen and modal.

## Storage and stability
- [ ] Change defaults, resume, undo, background and foreground. Force-stop disposable sessions during a chain and computer turn. Restore last complete position with correct names, sides and settings.
- [ ] Interrupt immediately after a result. Relaunch twice and verify no duplicates. Note which writes survived. Exercise undo where available, re-finish, delete one and clear test history. Relaunch and check no deleted result returns.
- [ ] Verify active duration excludes menu and background. Compare statistics by level, history order, filters, empty states, replay steps and automatic playback. Check replay never changes the active save.
- [ ] Play multiple games, restart 20 times, navigate rapidly and run a 30-minute offline session. Record responsiveness, memory trend, audio stability, crashes and Android not-responding dialogs.
- [ ] Test an offline cold launch again. Inspect actual data traffic and permissions separately with network available. Check deletion and OS restore behaviour. Review any failure in the [register](RELEASE_BLOCKERS.md).

Acceptance requires a named decision on the tested build. No physical test has been performed in M10.
