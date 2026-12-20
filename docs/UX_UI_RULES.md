# UX and UI rules

## Principles

- Optimize for a game master editing characters during play.
- Keep the interface compact, readable and fast to scan.
- Use French for user-facing text.
- Preserve the old-parchment RPG style in light mode and its dark-theme equivalent.
- Make errors clear and actionable. Avoid unnecessary status messages.

## Layout

- On a 1920 × 1080 desktop, six character sheets must fit horizontally.
- More than six characters use horizontal scrolling.
- Sheets do not scroll individually. The shared sheet area scrolls vertically and horizontally.
- The character bar remains fixed at the top, with `+` at the far right.
- Selecting a character brings its sheet into view without unexpectedly changing the vertical position.
- Each character card has a small trash icon at its top right. Deletion requires confirmation.
- Android and narrow browser layouts show one character. Horizontal swipes and arrow buttons loop in both directions.
- Android shows File and View actions as icon buttons in a fixed bottom bar.
- Vertical, horizontal and grid sections must remain responsive.

## Menus and saving

- Desktop native menus: **Fichier** contains new, open, save, save as and automatic save; **Affichage** contains dark mode.
- Mobile exposes the same actions in the bottom bar.
- Autosave waits 5 seconds after the last valid change and can be disabled.
- A save icon appears for at least 1 second when a write starts.
- Do not show passive file-association or local-copy restoration messages.
- Creating a file’s first character asks for the RPG and saves immediately.

## Character sheets

- Character and player names are mandatory at creation and read-only in the sheet header.
- COF V2 shows characteristics vertically, attacks horizontally, other values vertically, then level and XP.
- XP shows level, total XP, current-session XP, current entries, a new-session button and history.
- Every XP list ends with an empty draft row. Typing an action keeps it in place and creates another empty row below.
- XP values are optional and may be completed later.
- Empty draft rows are never saved or archived.

## Accessibility

- Use semantic buttons, labels and dialogs.
- Give icon-only controls accessible names and titles.
- Preserve visible focus states and keyboard access.
- Do not rely on color alone for important state.
- Mobile inputs must be large enough to prevent browser zoom.

## Decision log

| Date | Decision | Reason | Consequences | Status |
| --- | --- | --- | --- | --- |
| 2026-12-12 | Add dark mode with a persisted preference. | Support low-light play. | The system theme applies until the user chooses. | Active |
| 2026-12-12 | Adopt an old-parchment RPG style. | Match the tabletop context. | New UI must fit parchment and dark themes. | Active |
| 2026-12-13 | Move commands to native menus and an Android bottom bar. | Follow platform conventions and save space. | Desktop has no duplicate web menu. | Active |
| 2026-12-13 | Put character management in the top bar. | Faster access during play. | `+` is at the far right; cards have delete icons. | Active |
| 2026-12-13 | Remove the application title and reduce spacing. | Show more character data. | Six sheets fit at 1920 × 1080. | Active |
| 2026-12-13 | Use looping swipe navigation on mobile. | Quick one-handed character switching. | Gestures ignore interactive controls. | Active |
| 2026-12-13 | Use one shared sheet scroller. | Avoid nested scrolling and keep the top bar fixed. | Sheets expand to their full content height. | Active |
| 2026-12-13 | Place the XP draft row at the end. | New actions form a list in reading order. | Saved entries preserve input order. | Active |
| 2026-12-13 | Choose the RPG when creating the first character. | Make the file structure explicit. | COF V2 and imported definitions are offered. | Active |
| 2026-12-13 | Add an autosave toggle and a 1-second save icon. | Make saving controllable and visible. | Manual saving remains available. | Active |
| 2026-12-13 | Add Cats! La Mascarade as a built-in first-character choice and provide an importable definition. | Cover the supplied Cats character sheet without changing the shared editor. | Users can select or import the Cats schema; fields still follow the existing responsive layout rules. | Active |
| 2026-12-13 | Offer the COF V2 sheet as an importable template too. | Give users the same options for both built-in games. | Selecting COF V2 still requires no import; the existing import button accepts the standalone template. | Active |
| 2026-12-13 | Collapse the “Compétences” grid by default with a keyboard-accessible heading. | Make long sheets easier to scan. | Each character can expand its grid independently; validation reveals an invalid field before focusing it. | Superseded |
| 2026-12-13 | Give every sheet section a keyboard-accessible toggle. | Let players show only the parts of a sheet they need. | Sections start open except skill grids; validation opens collapsed ancestors before focusing an invalid field. | Active |
| 2026-12-13 | Replace the “Personnage et joueur” section with a compact read-only sheet header. | Keep identity visible at the top of the card without taking up a section. | The creation dialog still collects both names; RPG-specific identity fields remain editable. | Active |
| 2026-12-13 | Import legacy definitions without prompting; report unsupported format majors in French. | Keep older templates easy to use and explain why newer ones cannot be opened. | A supported legacy import follows the existing first-character flow; an unsupported major points users to a compatible app version. | Active |
| 2026-12-20 | Show Force, Agilité, Constitution, Intelligence, Perception, Volonté and Charisme vertically in that order. | Match the COF V2 sheet. | Both new built-in and imported COF V2 1.1.0 sheets use this order. | Active |
| 2026-12-20 | Offer stable desktop updates at launch with “Plus tard” selected by default. | Avoid unexpected downloads and restarts. | Show progress after consent, confirm before Windows exits, leave Linux restart and macOS installation to the user. | Active |
