# Asset provenance and production artwork

## Inventory

| Material | Origin and rights evidence | Required action |
|---|---|---|
| Board, medallion, pieces, crowns, textures and controls | Project code in src/ui/components and src/theme. Emblem.tsx describes original artwork. | Owner to confirm commercial rights to project work and grant permission to export the emblem. |
| Nine WAV files | assets/sounds/README.md records original synthesized effects, no samples, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). All nine appear in the Android export. | Keep provenance with the project. No third-party attribution stated. |
| Typography | Android serif and sans-serif system families. No font file shipped by the project. iOS specifies Georgia and System. | For marketing artwork use an independently licensed font and retain its licence. |
| Launcher, adaptive layers, splash and favicon PNGs | M1 scaffold. The 1024 px launcher is the blue Expo starter icon. Adaptive and splash files lack project-specific release approval. No explicit branded splash configuration. | Do not ship template marks as game branding. Favicon is web-only. |
| Router assets | Export includes expo-router icons and React Navigation variants. The installed package and all 14 direct runtime packages declare MIT in package-lock.json. | Preserve copyright and MIT notices. Verify upstream icon notices, transitive native licences and final merged resources against the actual build. |
| Store creatives | No approved marketing files or device screenshots available. | Owner to supply or approve creation and confirm promotional rights. |

Commercial clearance is incomplete. Package metadata does not establish ownership of every logo or a final native dependency inventory. Do not use flags, official seals, borrowed game artwork or unlicensed fonts.

## Artwork request

Use the approved overlapping ivory king and ebony piece on their walnut medallion with gold rim. Match Emblem.tsx and the existing Piece and WoodGrain rendering. Use emerald #176B3A, deep felt #0B4228 and gold #FFD166. Keep the mark legible at small sizes. Deliver editable source, export files and rights evidence.

| Deliverable | Specification |
|---|---|
| App icon | assets/icon.png, 1024 × 1024 opaque PNG, centred medallion on emerald, square canvas without baked corners |
| Adaptive foreground | assets/android-icon-foreground.png, 1024 × 1024 transparent PNG, keep essential mark within the central 66/108 diameter safe circle |
| Adaptive background | assets/android-icon-background.png, 1024 × 1024 opaque emerald felt to all edges. Also supply a transparent single-colour silhouette for android-icon-monochrome.png |
| Splash | assets/splash-icon.png, 1024 × 1024 transparent centred mark on configured emerald background, no small text. Approve compatible splash plugin if needed. Verify Android system masking and cold start |
| Play icon | 512 × 512, 32-bit PNG with alpha, at most 1,024 KB. Use the mark without imposed corner mask or rank badges |
| Feature graphic | 1024 × 500 JPEG or 24-bit PNG without alpha. Use a real board detail, medallion and title with safe central margins. No store badges, rankings or release claims |

Check [Android adaptive icons](https://developer.android.com/develop/ui/views/launch/icon_design_adaptive), [Expo icons and splash](https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/) and [Google Play asset rules](https://support.google.com/googleplay/android-developer/answer/9866151).
