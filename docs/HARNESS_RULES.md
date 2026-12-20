# Harness rules

These rules define how agents work on and validate this project.

## Before changing code

1. Read `AGENTS.md` and every mandatory document in `docs/`.
2. Inspect relevant code and tests before editing.
3. Ask the user when a design choice materially changes behavior or file format.
4. Do not change unrelated files or fix unrelated issues without permission.

## Commands

Run commands from `application-personnages/`.

| Purpose | Command |
| --- | --- |
| Tests | `npm test` |
| Web build | `npm run build` |
| Electron desktop app | `npm run desktop` |
| Linux x86-64 AppImage | `npm run desktop:build` |
| Windows x64 installer | `npm run desktop:build:win` |
| macOS DMG (host architecture) | `npm run desktop:build:mac` |
| Android debug APK | `npm run android:build` |

Do not run the web, desktop packaging, and Android builds concurrently in the same checkout; they all write `dist/`.

## Validation

- Run `npm test` for every code change.
- Run `npm run build` for UI, web or model changes.
- Run `npm run android:build` for changes affecting Android, shared UI or files used on Android.
- Use Chromium or Electron checks for interactive behavior such as layout, menus, dialogs, saving and gestures.
- Use temporary profiles and files outside user data. Remove temporary harnesses and artifacts after validation.
- Add focused tests for new or fixed behavior. Avoid tests that only restate constants or implementation details.
- Documentation-only changes need no tests unless documentation tests exist.
- Report what was not tested, especially Android behavior on a real device.

## Completion checklist

- Requested behavior is implemented and verified.
- Existing behavior is preserved.
- `README.md` is updated when users or file authors need the information.
- Every affected decision log has a new entry.
- Temporary files are removed.

## Decision log

| Date | Decision | Reason | Consequences | Status |
| --- | --- | --- | --- | --- |
| 2026-12-12 | Use Node’s built-in test runner. | Avoid unnecessary test dependencies. | Tests live in `test/` and run with `npm test`. | Active |
| 2026-12-13 | Verify interactive features in Chromium or Electron. | Unit tests do not cover layout or native integration. | Temporary harnesses must be isolated and removed. | Active |
| 2026-12-13 | Build the Android APK after relevant changes. | Detect Capacitor and Java integration failures. | APK builds are not real-device tests. | Active |
| 2026-12-13 | Run web and Android builds sequentially. | Both commands write `dist/`. | Concurrent builds are forbidden. | Active |
| 2026-12-13 | Make all four project documents mandatory reading. | Preserve decisions across future feature work. | Agents must update affected decision logs after changes. | Active |
| 2026-12-13 | Test built-in and importable Cats! La Mascarade definitions with model tests. | The new declarative sheet must validate and create autonomous character files. | Run the unit suite plus web and Android builds for this shared UI and model change. | Active |
| 2026-12-13 | Test that the standalone COF V2 file matches the built-in definition after parsing. | Prevent the importable schema or layout from drifting. | The unit suite checks the actual template through the normal definition parser. | Active |
| 2026-12-13 | Require the workspace RPG definition skill and migration regression tests for format changes. | Keep definition guidance current and protect older templates. | Update the skill with definition features; test legacy migration, unsupported versions, standalone parity, and independence from the save version. | Active |
| 2026-12-13 | Build the debug APK and x86-64 AppImage in GitHub Actions after tests pass. | Verify both packages and make them downloadable. | The jobs validate the APK signature and AppImage extraction; only a pushed `vX.Y.Z` tag can publish both artifacts to GitHub Releases. | Superseded |
| 2026-12-13 | Also build Windows x64 and macOS Apple Silicon and Intel packages on native GitHub Actions runners. | Verify and distribute all desktop targets alongside Android. | CI checks all five expected artifacts, verifies macOS disk images and ad-hoc signatures, and publishes only when all packaging jobs pass on a `vX.Y.Z` tag. | Active |
| 2026-12-13 | Provision Android command-line tools, platform 34, and build tools in CI. | The GitHub runner does not guarantee that `sdkmanager` is installed or on `PATH`. | The pinned setup action installs the SDK and exports `ANDROID_HOME` before the Gradle build. | Active |
| 2026-12-13 | Retry Android CI builds only after a Maven Central HTTP 429. | Let transient download rate limits clear without masking build failures. | Gradle gets at most two retries, after 30 and 60 seconds; Capacitor sync and repository settings are unchanged. | Active |
| 2026-12-20 | Test COF V2 characteristic order and saved values. | Distinguish the seven-field sheet from older files. | Also check the six-field layout fallback. | Active |
| 2026-12-20 | Require release tags to match the desktop package version and simulate updates in tests. | Keep published asset names discoverable. | Test version selection, confirmation, checksum rejection and platform handoffs without executing installers. | Active |
