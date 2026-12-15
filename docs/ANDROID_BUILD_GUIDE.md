# Android build guide | M10

No APK or AAB has been built. Commands below are for the owner after the listed approvals. Work from a clean checkout of the approved commit in a short Windows path. Keep .openbot, .env, credentials and private files out of the build context. Inspect the archive before allowing cloud upload. Never run a clean prebuild over hand-edited native work.

## Choose the build route

| Route | Requirements | Cost and tradeoffs |
|---|---|---|
| Local Gradle on Windows | Owner approves JDK, Android Studio or command line SDK, licences, downloads and test signing. No Expo account needed for local Gradle. | No build service charge. Source stays local. Large downloads, longer setup and local responsibility for signing. |
| EAS in Expo cloud | Owner approves source upload, account, project linking, CLI and signing custody. Check available credits and queue first. | [Expo pricing](https://expo.dev/pricing) lists 15 Android builds on the free monthly plan with low priority. Actual allowance unknown. Stop before billing or upgrade. |

Prefer one free EAS preview if the owner accepts cloud processing. Otherwise use local Gradle. EAS local build is not the Windows route here. No accounts, sign-ins, charges, uploads or key generation have been performed.

## Before any distributable build

1. Confirm the package name in Play Console and ownership of the intended namespace. Replace only expo.android.package in app.json after approval. Changing it creates separate storage and installation identity. Decide the six dependency updates, rerun regression tests and approve final assets.
2. Check the version, versionCode, portrait layout, icon layers, release permissions and backup flag. The local app version is authoritative in eas.json. Increment versionCode for each new Play artifact. Version code 1 is reserved for the first upload if unused.
3. Use the approved lockfile. Build tools can require network access. The installed release should work without it.

```powershell
npm ci
npm run typecheck
npm run lint
npm test -- --ci
npx expo-doctor
$env:SL_OFFLINE_BUILD = '1'
npx expo config --type introspect
```

## Local option

Install a compatible JDK (start with 17), SDK platform 37, Build Tools 37.0.0, Platform Tools, command line tools, NDK 27.1.12297006 and the CMake version requested by Gradle. Use SDK Manager and review licence terms. Set JAVA_HOME and ANDROID_HOME and add their bin, platform-tools and command-line tools bin directories to PATH. The bundled template supplies a Gradle 9.4.1 wrapper. Check java -version, javac -version, adb version and sdkmanager --list_installed.

For development use a separate clean checkout with SL_OFFLINE_BUILD unset. Run `npx expo run:android` for a debug APK with Metro. Do not reuse the debug native manifest for offline builds.

For standalone preview, in a fresh checkout with the approved local test signing arrangement, run the following. The template's release build type points to debug signing unless deliberately replaced. A debug-signed release-mode APK may be used only for private testing with an approved test key. Never use that key for Play. Verify signing before installation.

```powershell
$env:SL_OFFLINE_BUILD = '1'
npx expo prebuild --platform android --no-install
Set-Location android
.\gradlew.bat :app:assembleRelease
Set-Location ..
$apk = (Resolve-Path android/app/build/outputs/apk/release/app-release.apk).Path
```

For a production bundle, first replace the generated release signing configuration using the [Expo local signing guide](https://docs.expo.dev/guides/local-app-production/) with owner-approved credentials held outside the repo. In Android Studio select Build > Generate Signed Bundle / APK > Android App Bundle, select app, the approved upload key and release variant. Alternatively after configuring Gradle release signing run these commands. Recheck signing after every prebuild.

```powershell
Set-Location android
.\gradlew.bat :app:bundleRelease
jarsigner -verify -verbose -certs app/build/outputs/bundle/release/app-release.aab
Set-Location ..
```

The Gradle output is android/app/build/outputs/bundle/release/app-release.aab. Verify the certificate against the owner's upload certificate. An AAB cannot be installed using adb install. Validate with bundletool and use an approved Play test track to verify Play-delivered splits.

## EAS option

Use an approved EAS CLI version, log in interactively and verify the owner with `eas whoami`. Run `eas init` only after project creation or linking is authorised. With dynamic configuration, set the returned project ID under expo.extra.eas.projectId in app.json if requested. Keep the existing profiles. Review `eas build:inspect -p android -s archive -o ../sl-archive --profile preview` before upload. Private source is sent to Expo for builds. Confirm the correct account, quota, credentials and access to artifacts. Never enable auto-submit. Each cloud build needs approval.

| Profile | Command | Purpose |
|---|---|---|
| development | `eas build -p android --profile development` | Gradle assembleDebug, Metro required, no expo-dev-client dependency |
| preview | `eas build -p android --profile preview` | Internal release APK, bundled JS, offline flag enabled |
| production | `eas build -p android --profile production` | Store AAB, offline flag enabled, approved upload signing required |

Download the APK from the authorised build details and set $apk to its absolute path. Treat internal links as sensitive. See [APK builds](https://docs.expo.dev/build-reference/apk/) and [profile settings](https://docs.expo.dev/eas/json/).

## Verify and install the preview

Use Android SDK tools. Verify the checksum against the build output, certificate identity, final application ID, version, target API and permissions. Reject a standalone build with Internet, recording, storage, overlay or unrelated access pending investigation. Inspect exported components, release debuggability and backup settings with Android Studio APK Analyzer. Confirm on a 16 KB environment as well.

```powershell
Get-FileHash -Algorithm SHA256 $apk
& "$env:ANDROID_HOME\build-tools\37.0.0\apksigner.bat" verify --verbose --print-certs $apk
apkanalyzer manifest application-id $apk
apkanalyzer manifest target-sdk $apk
apkanalyzer manifest permissions $apk
apkanalyzer manifest debuggable $apk
adb devices -l
```

Enable USB debugging on the designated test phone, authorise only this computer and select its serial. Test on a fresh device or isolated test profile to preserve personal saves. Do not uninstall an existing copy or clear its data without permission.

```powershell
$serial = Read-Host 'Test device serial'
adb -s $serial install $apk
```

Use `adb -s $serial install -r $apk` only for an authorised same-ID, same-signer update. For signature conflicts stop and use a separate test device. Disconnect USB, stop Metro, switch on airplane mode and start from the launcher. Complete [device acceptance](ANDROID_DEVICE_ACCEPTANCE_CHECKLIST.md). Revoke USB debugging access when finished.

## Key ownership and recovery

The developer owns the account and controls the upload key. Enable strong account authentication. With [Play App Signing](https://developer.android.com/studio/publish/app-signing), Google signs delivered APKs with the app signing key. Keep the upload key separate. Decide between owner-managed and EAS-managed credentials before any prompt that generates a key. Use a restricted vault and two encrypted backups in separate locations. Store passwords separately, record alias and public certificate fingerprints, and test restoration privately. Limit access and document who can recover the account. For a lost or compromised upload key, request an upload key reset through Play Console. App signing key recovery or upgrade follows separate Play procedures. Never commit secrets, print passwords or put them in commands or build logs.
