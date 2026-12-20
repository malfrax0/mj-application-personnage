# Architecture

## Purpose

Personnages RPG is a local character-sheet application for Linux, Windows, macOS and Android. It uses web technologies and edits custom JSON files without a server.

## Stack and entry points

- **Vite** builds `index.html` and `src/` into `dist/`.
- **Electron** (`electron/main.cjs`, `electron/preload.cjs`) provides the Linux, Windows and macOS shell, native menus and file dialogs.
- **Capacitor** (`android/`) provides the Android shell. `CharacterFiles.java` opens and saves Android documents.
- **Zod** validates file contents in `src/model.js`.
- The UI uses plain JavaScript and CSS, without a UI framework.

## Modules

| Path | Responsibility |
| --- | --- |
| `src/main.js` | UI rendering, state, menus, dialogs, character and XP actions, navigation and persistence wiring |
| `src/model.js` | File and definition schemas, parsing, serialization, defaults, layouts and XP calculations |
| `src/files.js` | Platform abstraction for Electron, Android and browser file operations |
| `src/autosave.js` | Serialized writes, 5-second debounce, revision tracking, pause/resume and enable/disable |
| `src/first-character.js` | Transactional first-character save |
| `src/navigation.js` | Looping character navigation and swipe detection |
| `src/style.css` | Parchment and dark themes, responsive layouts and mobile controls |
| `electron/` | Desktop menus, IPC handlers and filesystem access |
| `android/app/src/main/java/fr/personnagesrpg/app/CharacterFiles.java` | Android Storage Access Framework bridge |
| `test/` | Node test suite |

## Data model

### `.rpg_characters`

UTF-8 JSON with `version: 1`:

- optional `rpg`: selected game name;
- `schema`: `text`, `number` and `select` fields;
- optional `layout`: ordered `vertical`, `horizontal` or `grid` sections, referencing each schema field exactly once;
- `personnages`: characters with mandatory `nom` and `joueur`, schema `valeurs`, and optional `experience`.

XP is stored as current entries and dated historical sessions. Totals are derived and not stored.

### `.rpg_character_def`

UTF-8 JSON with a string `version` (`X.Y.Z`), `name`, `schema` and optional `layout`. It contains no characters. `X` is the format major; `Y` and `Z` revise an individual template. The importer supports major `1` and migrates legacy numeric `1` to `"1.0.0"` in memory. A breaking format change requires a major bump and a tested migration from all supported formats. When chosen for a file’s first character, only `name` (as `rpg`), `schema` and `layout` are copied into the `.rpg_characters` file. Saves retain their independent numeric version and do not depend on the definition file.

## State and persistence

- In-memory `data` is the source of truth for the open file.
- Every valid edit immediately updates a localStorage recovery copy.
- File writes go through `createAutosave`. When enabled and a destination exists, automatic writes run 5 seconds after the last valid change. Manual saving remains available.
- The first character requires a successful save. Cancellation or failure restores the previous data and dirty state.
- Opening and creating files are serialized transitions that pause autosave.
- Theme and autosave preferences are stored separately in localStorage.

## Platform behavior

- **Electron**: native dialogs and menus. Renderer access is limited to the preload API.
- **Android**: Storage Access Framework and a bottom menu. Opened character files may become save destinations; imported definitions cannot.
- **Browser development mode**: imports through a file picker and exports by download. It cannot rewrite selected files.

## Rendering

`render()` rebuilds the character list and sheets after structural changes. Field inputs update state directly where possible to preserve focus. The shared `#sheets` scroller handles horizontal and vertical scrolling; individual sheets do not scroll. Mobile layouts display only the active sheet.

## Decision log

| Date | Decision | Reason | Consequences | Status |
| --- | --- | --- | --- | --- |
| 2026-12-12 | Build an independent app with Vite, Electron, Capacitor and Zod. | Share a web UI between Linux and Android while using native file access. | Platform-specific code stays in Electron and Android bridges. | Active |
| 2026-12-12 | Store character data as declarative JSON, not executable Zod code. | Prevent code execution and keep files editable. | Zod validates data loaded from files. | Active |
| 2026-12-12 | Keep `nom` and `joueur` outside the configurable schema and make them mandatory. | Every character must remain identifiable. | Schema fields cannot use reserved identifiers. | Active |
| 2026-12-12 | Add optional vertical, horizontal and grid layouts. | RPG sheets need structured presentation. | Every schema field must appear exactly once in a layout. | Active |
| 2026-12-13 | Store XP per character as current entries and dated history. | Game masters need session-based tracking. | Totals are derived; empty draft rows are not persisted. | Active |
| 2026-12-13 | Make the first-character save transactional. | A newly created file must have a destination. | Failed or cancelled saves roll back proposed data. | Active |
| 2026-12-13 | Use one shared sheet scroller. | Keep the character bar fixed and avoid nested scrolling. | Sheets have no internal scrolling. | Active |
| 2026-12-13 | Select one RPG per file with its first character. | Characters in one file share a schema. | COF V2 is built in; custom definitions are copied into the file. | Active |
| 2026-12-13 | Add `.rpg_character_def` definitions. | Users need custom RPG systems. | Definitions are imported but never become save destinations. | Active |
| 2026-12-13 | Use a 5-second autosave delay with a persistent toggle. | Faster saving with user control. | Manual and mandatory first saves remain available. | Active |
| 2026-12-13 | Add a built-in Cats! La Mascarade definition alongside COF V2. | Users need a ready-to-use feline RPG sheet. | The Cats schema and layout are declarative and copied into character files like custom definitions. | Active |
| 2026-12-13 | Require architecture, security, UX/UI and harness documents with decision logs. | Preserve project decisions across future agent work. | Agents must read the documents and update affected logs. | Active |
| 2026-12-13 | Provide a standalone COF V2 definition alongside the built-in sheet. | Make the COF V2 schema and layout available as an editable template, like Cats! La Mascarade. | The standalone file uses the existing import format; the application does not depend on it. | Active |
| 2026-12-13 | Render grids titled “Compétences” as native disclosures. | Keep long skill grids compact, including in existing character files. | Expansion is tracked in memory per character and section; neither file format changes. | Superseded |
| 2026-12-13 | Render every character sheet section as a native disclosure. | Apply folding consistently to built-in and custom sheets. | Named sections and layout positions have separate in-memory state per character; neither file format changes. | Active |
| 2026-12-13 | Render `nom` and `joueur` as text in the shared sheet header instead of a separate section. | Remove duplicate identity controls and free vertical space. | Both names remain required; file formats and RPG-specific layouts are unchanged. | Active |
| 2026-12-13 | Version RPG definitions as `X.Y.Z`, independently of character saves. | Distinguish breaking format changes from revisions to a sheet. | Major `1` accepts legacy numeric `1` through in-memory migration; future breaking changes must ship tested migrations. | Active |
| 2026-12-13 | Package the Electron desktop app as a Linux x86-64 AppImage with Electron Builder. | Let users run the desktop app without a Node.js development setup. | The AppImage bundles the Vite output and Electron entry points; the Android build remains Capacitor and Gradle. | Active |
| 2026-12-13 | Package the same Electron app as an x64 Windows NSIS installer and native Apple Silicon and Intel macOS DMGs. | Distribute it to other desktop users without Node.js. | All desktop targets bundle the same renderer and Electron entry points. | Active |
| 2026-12-20 | Recognize both COF V2 schemas when layout is absent. | Template 1.1.0 has seven characteristics instead of six. | Older files keep their original grouping without converting values. | Active |
| 2026-12-20 | Check GitHub Releases asynchronously from packaged Electron’s main process. | Offer stable desktop updates without blocking offline play. | Replace Linux AppImages atomically, launch Windows setup or open a macOS DMG; no renderer bridge or Android changes. | Active |
