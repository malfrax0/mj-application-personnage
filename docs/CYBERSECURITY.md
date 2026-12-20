# Cybersecurity

## Security model

The application is local-first. It has no server, accounts or remote synchronization. Main threats are malicious or malformed imported files, excessive renderer privileges, accidental overwriting of user files, and data loss.

## Rules

1. Treat `.rpg_characters`, `.rpg_character_def`, localStorage contents and file names as untrusted.
2. Parse JSON with `JSON.parse`, validate it with Zod, and reject invalid data instead of silently correcting it.
3. Never execute code from files. Do not add `eval`, `new Function`, data-driven dynamic imports or executable schema formats.
4. Render user data through `textContent`, input values or DOM APIs. Use `innerHTML` only for constant markup.
5. Keep Electron `contextIsolation: true`, `nodeIntegration: false` and `sandbox: true`. Expose narrow preload functions, never raw Node, IPC or filesystem objects.
6. Validate tokens, paths and inputs in main-process IPC. Only paths selected through native dialogs may become save destinations.
7. Imported definitions must never become save destinations.
8. Preserve rollback behavior for operations that may fail or be cancelled.
9. Do not add network access, telemetry, external fonts or remote scripts without an explicit user request and a security review.
10. Do not log or transmit character contents.
11. Before adding dependencies, prefer existing tools and review necessity, maintenance and vulnerabilities.
12. Do not commit secrets, signing keys, local SDK paths or personal character files.

## Current controls

- Zod enforces field types, references, select options and size limits for schema, layout and character arrays.
- Reserved field identifiers include `constructor` and `prototype`.
- Electron denies new windows and navigation.
- The Electron renderer uses a sandboxed preload bridge.
- Opened files become save destinations only after successful parsing and exact-token activation.
- Android rejects files over 10 MB.
- Android uses the Storage Access Framework and requests write permission for character files only, not definitions.
- Invalid input fields block saves and transitions.
- Cancelled or failed mandatory first saves roll back.

## Known risks and follow-up candidates

- Electron has no maximum file size before reading.
- Text values and XP entry arrays have no explicit application limits.
- `index.html` has no Content Security Policy.
- The Android manifest declares `INTERNET` and `allowBackup="true"`.
- Development dependencies previously had `npm audit` findings; production dependencies had none at that time.
- The local recovery copy is unencrypted browser storage.

Address these only when requested or when a change touches the related area. Record the decision below.

## Decision log

| Date | Decision | Reason | Consequences | Status |
| --- | --- | --- | --- | --- |
| 2026-12-12 | Use declarative JSON validated by Zod. | Avoid executing file contents. | Invalid files are rejected without changing current data. | Active |
| 2026-12-12 | Isolate the Electron renderer behind a narrow preload API. | Limit damage from renderer compromise. | New native capabilities require explicit IPC handlers. | Active |
| 2026-12-12 | Keep a local recovery copy. | Reduce data loss after crashes or failed writes. | Data remains unencrypted on the device. | Active |
| 2026-12-13 | Activate opened files only after successful parsing. | Prevent invalid files from becoming save destinations. | Failed openings do not change the destination. | Active |
| 2026-12-13 | Roll back cancelled or failed first saves. | Avoid unsaved partially created files. | Previous data and dirty state are restored. | Active |
| 2026-12-13 | Open definitions read-only. | Importing a definition must never overwrite it. | Android requests no write permission; Electron does not activate definition paths. | Active |
| 2026-12-13 | Document known security gaps without changing them in this task. | Keep the requested scope while making risks visible. | Future work in related areas must consider these risks. | Active |
| 2026-12-13 | Keep definition migrations in memory and validate supported versions before use. | Preserve source files and reject unknown or malformed imports. | Migration never changes file permissions or save destinations. | Active |
| 2026-12-13 | Pin CI actions to commits and grant release write access only to the tag publication job. | Keep build jobs read-only and limit publishing privileges. | Android uses the runner's debug key; no production signing secrets are added. Electron Builder is a locked dev dependency, not an app runtime dependency. | Active |
| 2026-12-13 | Build Windows without Authenticode and macOS with ad-hoc signing only. | Produce downloadable builds without distributing signing credentials to CI. | SmartScreen or Gatekeeper may warn or block installation; the macOS packages are not notarized. | Active |
| 2026-12-20 | Allow packaged Electron to contact GitHub for updates. | Users requested startup checks and confirmed downloads. | GitHub sees request metadata, not character data. Fixed HTTPS origins, version and asset checks, size limits and GitHub SHA-256 verification protect downloads but do not authenticate publishers independently of GitHub. Windows and macOS handoffs leave packages in OS temporary storage. | Active |
