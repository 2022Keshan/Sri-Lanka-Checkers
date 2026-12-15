# M10 | Sri Lanka Checkers Android release preparation

15 December 2026 · Local work on develop · **Hold public release**

The offline feature set is frozen. All 646 automated tests passed. No APK or AAB was built, installed, uploaded or published. Standalone acceptance and commercial clearance are open.

## Repository evidence

HEAD started at M9 0d944c3. The owner provisionally accepted M9. Remote develop still pointed to 11b6cc1 (M8) on both checks. The baseline ran 48 suites and 641 tests successfully in 69.159 seconds. Reviewed the seven available acceptance reports for M3, M5, M6, M7, M7-R1, M8 and M9. Prior reports document the frozen engine, offline modes, saving, AI, polish and history. M8 still contains a results placeholder. No previous report establishes standalone acceptance. No diff in src/core or docs/GAME_RULES.md since 7538b7d. Rule set v1.0.0 and engine serialization stay unchanged. Main stays at 330ee4d. No changes to package files, workflows, existing tsconfig.json edits or .openbot. No push.

## Owner decisions in one place

1. Approve **com.srilankacheckers.game** only after confirming namespace rights and Play registration availability, or supply another final ID. The project still uses provisional lk.slcheckers.app. Changing ID does not migrate local data.
2. Approve the six-package alignment below as a separate tested change. No broad update or forced audit fix.
3. Select free-quota EAS preview with explicit approval for CLI, project linking, source processing and test signing, or approve the local Android toolchain and test signing. Choose signing custody separately before an upload key is created.
4. Supply approved artwork or authorise export of the existing medallion and creation of the [specified assets](ASSET_LICENCES.md). Confirm rights to artwork, sound and third-party notices.
5. Provide developer name, monitored contact, account type and creation date, intended audience, regions and pricing. Review the [policy](PRIVACY_POLICY_DRAFT.md) and [listing](STORE_LISTING_DRAFT.md). Approve hosting and in-app policy integration separately.
6. Provide a designated Android test phone and approve installation of the verified preview. Sign off on the [device checklist](ANDROID_DEVICE_ACCEPTANCE_CHECKLIST.md). Play uploads, payments, submissions and publication need separate authorisation. Remote publication of commits remains with the owner.

## Configuration and interface

Expo metadata now sets Sri Lanka Checkers, sri-lanka-checkers, 1.0.0, versionCode 1 and portrait. English is the existing UI and proposed default listing language. Game > Board is a Console selection. Package.json retains the private development package version 0.1.0. Home and Settings display the Expo version. The shared Expo version also applies to a future iOS build. No iOS identifier changed.

Reviewed Home, mode and difficulty choice, board, Rules, Settings, result actions, History, details, Statistics and Replay in source. Removed the wooden-theme development footer, replaced approval wording with family rules and hid the disabled Coming Soon card for the frozen offline release. No online route was introduced. Three existing UI tests now assert the production copy and absence of the unavailable mode. Continue, filters, empty states, replay fallback, save errors and confirmations remain. No broken internal destination found in source. Native keyboard, Back, small touch targets, hardware insets and navigation gestures require hardware checks. SafeAreaProvider and screen safe areas remain. Predictive Back is currently disabled in config. Check actual target-36 behaviour.

## Dependency review

The installed Expo 58.1.1 bundledNativeModules.json matches the five installed companion versions. The SDK guidance returned by Expo Doctor is newer than this locked snapshot. This drift already appears in M3. npm ci reproduced the lock. Expo Router and screens need newer minor ranges and React Native is pinned exactly.

| Package | Installed | Doctor recommendation | Regression focus |
|---|---|---|---|
| expo | 58.1.1 | ~58.1.3 | Config plugins, prebuild and native linking |
| expo-router | 58.0.34 | ~58.1.0 | Routes, focus, duplicate navigation |
| react-native-screens | 4.30.1 | ~4.31.0 | Back, modal transitions, insets |
| @expo/metro-runtime | 58.0.18 | ~58.0.19 | Cold load and bundled assets |
| expo-status-bar | 58.0.5 | ~58.0.6 | Edge-to-edge contrast |
| react-native | 0.88.1 | 0.88.2 | Hermes, native ABI, audio, motion and memory |

After approval, update Expo within SDK 58 first, check the resolved compatibility matrix and align only these companions. Stop if further direct changes are required. Inspect lockfile and peer changes, repeat all checks, regenerate native projects in an isolated checkout and test the signed preview. Retain the current lockfile for rollback. A passing JS export does not establish native compatibility.

### Security audit

npm audit found 22 moderate affected package entries, zero high or critical. The omit-dev view kept 20. Only jest-expo and @react-native/jest-preset disappeared by package name. npm also counts propagated dependency paths, including Jest peer tooling and Expo fingerprinting. This is not 22 distinct vulnerabilities in the game.

The two underlying packages have five advisory IDs. glob 13.0.7 and nested 10.5.0 have differing exposure to [cancellation](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4), [ignore expansion](https://github.com/advisories/GHSA-qxr8-q827-836c) and [ignore matching](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g). minimatch 10.2.6 and 9.0.9 are affected by [pattern amplification](https://github.com/advisories/GHSA-g3hv-75wg-m249) and [escaping errors](https://github.com/advisories/GHSA-c859-jr93-m5j4). These are file-selection and resource-consumption risks for development and build inputs. Restrict builds to reviewed source and trusted patterns. Review compatible parent-package fixes after Expo alignment. Do not override transitive majors.

An additional Android source-map export contained 1,173 source paths including the history implementation and no glob, minimatch, @expo/fingerprint, Jest or test-exclude modules. No reachable game path to those advisories was identified. Native library scanning remains outstanding. No broad fix, dependency change or new service was used.

## Privacy and permissions

| Data | Local use | Retention |
|---|---|---|
| sl.match | Names, colours, mode, difficulty, positions, paths, local ID, timestamps, elapsed time and finalization token | One slot including latest terminal state until replaced |
| sl.settings | Default names, sound, vibration, hint, animation and motion choices | Until changed, reset or app data removed |
| sl.history | Completed summaries, replay, identifiers, times and last receipt | Latest 200, individual deletion or clear. Receipt survives deletion |
| Computed state | Statistics, search, selection and animation | Calculated in memory |

No app-authored transmission of player information, external account, ad, analytics, tracking or cloud save integration was identified. AsyncStorage is local without independent app-level encryption. Names may be identifying and shared-device users can see them. Android backup is explicitly disabled. [Device transfers](https://developer.android.com/identity/data/autobackup) can vary by device. OS, store and development-tool behaviour are separate. No live packet or signed-manifest verification was possible.

SL_OFFLINE_BUILD=1 is set in preview and production. [Expo config inspection](https://docs.expo.dev/guides/permissions/) showed remove directives for Internet, microphone, legacy shared storage and overlays. VIBRATE supports optional pulses and MODIFY_AUDIO_SETTINGS comes from expo-audio. Recording and background playback remain off. Debug needs Metro network access. Verify the fully merged manifest for additional permissions, network access and exported components before any declaration.

## Recovery

A newly finished match includes a unique finalization token in the existing checksum-protected match envelope. A corresponding receipt is saved with the history array. If the terminal write survives without the matching history write, startup validates the terminal save, reconstructs the result using the engine and merges by match ID. A receipt remains after individual deletion or clear. An unfinished save wins on Undo. A new finish receives a different token. Legacy unmarked endings are never imported. No new storage key or engine schema change.

Five regression cases cover repeat recovery, individual deletion, clear, re-finishing after Undo with unrelated history and unmarked legacy endings. Existing corruption isolation, serialized writes, retry and 200-entry retention remain. Writes are not atomic. If neither write persists, an older active position survives, a newer match replaces the slot, or data is damaged, recovery can be incomplete. A history-first interruption with an older active save still favours the active position. Deletion is durable only after its storage write succeeds.

## Performance evidence

Single Windows Node 24 sample with production TypeScript modules in memory, no UI renderer. Opening AI return times were Easy 4.6 ms, Medium 28.0 ms, Hard 856.5 ms and Expert 1,999.6 ms. A second Hard call using the hint budget took 849.4 ms. These exclude presentation delays. Search yields cooperatively and checks cancellation. Single engine operations can overrun the target slice.

100 opening board view-model calculations took 35.9 ms. 1,000 pure restarts took 71.3 ms. A seed-12345 game with 149 turns was copied to 200 different IDs for the storage sample. Parsing and validating 371,465 characters took 12.1 ms. Reconstructing 150 replay frames took 57.0 ms. Retained Node heap increased about 651 KB after explicit garbage collection with rows and frames retained. This is a single sample, not a leak test or device startup measurement.

Startup reads settings, game and history before routing. Replay construction is synchronous on opening details. Profile long matches on lower-end hardware. Board memoization, native-driver motion, reduced motion, bounded audio voices with cleanup, guarded Android pulses, navigation locking and computer cancellation remain. Cold launch, real rendering, audio latency, gesture navigation, battery use, memory growth and Expert responsiveness on Android are unmeasured.

## Build environment and status

Node 24.14.0, npm 11.9.0, Git 2.53.0.windows.1, local Expo CLI and about 306.5 GiB free on C. No Java, javac, Android SDK, build tools, sdkmanager, adb, Gradle or EAS CLI detected on PATH or inspected standard paths. No connected Android or ADB interface identified by Windows. ADB confirmation unavailable. No original EAS configuration or generated Android project. Template wrapper and SDK versions are listed in the [Android build guide](ANDROID_BUILD_GUIDE.md). New eas.json profiles are prepared but untested by EAS. Neither an APK nor an AAB exists from M10. No key or account was created.

## Automated validation

| Check | Result |
|---|---|
| npm ci | Passed, 1,281 packages installed. Existing deprecations and 22 moderate entries |
| npm run typecheck | Passed |
| npm run lint | Passed, zero warnings |
| npm test -- --ci | 48 suites, 646 passed in 76.381 s, two workers, no timeout |
| npm test -- --ci --runInBand --coverage | 48 suites, 646 passed in 113.935 s |
| npx expo-doctor | 19/20, SDK alignment warning above |
| npx expo export --platform android | Passed, 1,204 modules, 35 assets, 2,670,964-byte Hermes bundle |

| Coverage | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| Repository | 96.88% | 93.61% | 97.33% | 97.37% |
| Core | 98.48% | 97.14% | 100% | 98.44% |
| Persistence | 97.04% | 95.13% | 100% | 99.31% |

No test removed, timeout raised or coverage exclusion changed. The two-worker configuration remains unchanged. No new Expo Doctor failure. No remote CI or device test.

## Release sequence

Resolve the [issue register](RELEASE_BLOCKERS.md), approve identity and build choices, align dependencies, clear rights and finalise assets, verify a signed offline APK on hardware, complete privacy and listing work, validate a signed AAB and test Play-delivered builds. Follow the [Google Play checklist](GOOGLE_PLAY_RELEASE_CHECKLIST.md) including applicable closed testing, production access and explicit release approval. No M11 work.
