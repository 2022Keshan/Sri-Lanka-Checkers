# Release issue register | M10

P0 stops distribution. P1 must be resolved before public release. P2 may be deferred with evidence. P3 is optional. Unverified gates are distinguished from observed defects.

| ID | Severity | Issue and evidence | Resolution | Status | Approval | Impact |
|---|---|---|---|---|---|---|
| A | P0 | No standalone APK or AAB. No local SDK, JDK or EAS setup detected | Select build route, assign credentials and verify installation, signing, ABI, 16 KB support and release manifest | Blocked | Owner approves tools or Expo processing and key custody | Cannot verify or distribute a binary |
| B | P0 | No standalone device acceptance or measured cold start | Execute device checklist on production-like builds, include low-end phone and investigate any crashes, stalls, illegal moves or lost progress | Pending | Device access and sign-off | Quality unknown |
| C | P0 | Current package is provisional. Proposed name has syntax checks only | Confirm namespace, registration and signing ownership before switching | Open | Final ID and account owner | Permanent Play identity |
| D | P0 | Play account status, production access and applicable closed testing unknown | Verify account, test tracks, feedback and access | Open | Owner and separate upload approval | Submission blocked |
| E | P1 | Policy has placeholders. No in-app policy or hosted URL. Final SDK traffic unmeasured | Confirm developer identity, inspect final build, approve and host policy, include in app, reconcile Data Safety | Draft | Contact, policy, hosting, declarations | Play compliance |
| F | P1 | Starter icon and no approved splash, Play graphics, screenshots or complete native notices | Export approved medallion, supply licences and capture real screens | Open | Art and commercial clearance | Brand and listing incomplete |
| G | P1 | Expo Doctor SDK drift in six packages | Approve minimal alignment or document evidence supporting current pins after native testing | Decision needed | Version changes | Native compatibility unverified |
| H | P1 | Separate writes can leave a terminal save without history | Token and receipt recovery covered by five tests. Validate interruption, Undo and deletion on device | Corrected locally, device check pending | Device sign-off | Result consistency |
| I | P2 | npm reports moderate file-matching advisories in build tools, absent from exported JS map | Review upstream compatible patches and repeat audit before release. Escalate if runtime path appears | Tracked | Dependency change only | Build hygiene |
| J | P2 | Remote develop is at M8. M9 and M10 are local | Owner reviews and publishes approved commits when ready | Pending | Manual owner push | Remote builds would use old source |
| K | P2 | Small board cells and on-device system navigation remain unmeasured | Verify gestures, bars, font scaling and practical touch targets. Escalate any inaccessible action | Pending | Device sign-off | Usability |
| L | P3 | No repeatable device performance baseline | Retain startup, input and memory measurements with release evidence | Deferred | None now | Future comparisons only |

No new game rule or engine defect was demonstrated by local validation. Add a separate P0 ticket for any reproducible crash, illegal move, sensitive-data exposure, install failure, input freeze or persistent data loss discovered on hardware.
