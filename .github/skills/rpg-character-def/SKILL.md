---
name: rpg-character-def
description: "Use when creating or editing .rpg_character_def templates, changing RPG character sheet fields or layout, adding definition features, or modifying import validation, X.Y.Z versioning, and migrations in Personnages RPG."
---

# RPG character definitions

Use this skill to author templates or extend what definitions can express. Read the project `AGENTS.md` and the documents it requires. Use `src/model.js` and `test/model.test.js` as the executable contract.

## Current contract

- A `.rpg_character_def` is UTF-8 JSON with `version`, `name`, `schema`, and optional `layout`. It is declarative data, not code. It contains no `personnages`, `valeurs`, XP data, or other extra properties.
- `version` is a string `X.Y.Z` with non-negative decimal components and no leading zeros. The current supported major is `1`; import accepts any `1.Y.Z` that satisfies the schema. Legacy numeric `1` is migrated to `"1.0.0"` in memory. An invalid version or unsupported major is rejected.
- `name` is the nonblank game name. `schema` has up to 200 fields with unique IDs. An ID starts with an ASCII letter, uses only ASCII letters, digits and `_`, and cannot be `nom`, `joueur`, `constructor`, or `prototype`. Each field has a nonempty `label` and `type` (`text`, `number`, or `select`). Only `select` has `options`, a nonempty list of distinct nonempty strings. New characters start with empty text, zero numbers, and the first select option.
- `layout` has up to 200 ordered sections. Each has a nonempty `label`, a `direction` (`vertical`, `horizontal`, or `grid`), and a nonempty `fields` array (up to 200 IDs). When present, it references every schema field exactly once. Without layout, `getLayout()` uses the COF layout for matching numeric fields or a default grid for other nonempty schemas.
- `nom` and `joueur` are collected at creation and displayed in the read-only sheet header. `niveau`, when defined, appears in **Expérience** rather than its normal position; it still needs a layout reference if `layout` is present. A grid titled **Compétences** starts collapsed; other sections start open.
- Import selects a template when creating the first character. Only the name (as `rpg`), schema, and layout are copied into the independent `.rpg_characters` save, whose version remains numeric `1`. Editing or importing a newer template does not update existing saves. Imported definitions stay read-only and never become save destinations.

## Author or extend

COF V2 `1.1.0` uses Force, Agilité, Constitution, Intelligence, Perception, Volonté and Charisme. Preserve the six-field fallback for older COF files without a layout.

1. For a new template, start from `exemple.rpg_character_def` and use `"1.0.0"` with the current format. Keep IDs stable when possible. Use French for built-in labels and user-facing messages.
2. For built-in changes, keep the standalone templates (`cats-la-mascarade.rpg_character_def`, `cof-v2.rpg_character_def`) in sync with `catsDefinition()` and `cofDefinition()` in `src/model.js`. COF derives its schema/layout from `defaultFile()`.
3. For an engine feature, trace `parseDefinition()` and `fileFromDefinition()` in `src/model.js` through import, rendering, and save in `src/main.js`. Check how shared field/layout changes affect `parseFile()`, `serialize()`, `newCharacter()`, and saved sheets. Keep strict validation and render imported text as text. Do not execute data or add write access to the template.
4. Add focused tests in `test/model.test.js`. Check import and conversion to an independent save, standalone/built-in parity, and relevant invalid cases. For rendering changes, verify the result in Chromium or Electron. Run `npm test` and sequential `npm run build` / `npm run android:build` as required by the harness. Update this skill, the README, and affected decision logs when the definition contract or feature set changes.

## Versioning and mandatory migrations

- `X` versions the shared format: bump it only if a previously valid definition would fail or change meaning due to a system change (for example, replacing a field type or changing layout semantics). Reset `Y.Z` for definitions published on the new major.
- `Y` revisions belong to each sheet: bump `Y` and reset `Z` for substantive template changes within the same format (for example adding a field or reorganizing sections). Bump only `Z` for corrections such as fixing a label. Do not bump these numbers for app releases or engine-only changes that leave the template untouched.
- Before merging a breaking change, implement an explicit, deterministic migration path from every previously supported format, including legacy numeric `1`, to the current format. Validate source data against its known format and validate the migrated result before use. Preserve meaning, reject malformed or unknown formats with an actionable error, and never rewrite the imported file. Do not relabel old data as current unless that fully preserves its meaning.
- Add representative old-format fixtures and regression tests that assert preserved fields and layout, valid save conversion, and rejection of malformed or unsupported definitions. If a change also breaks the `.rpg_characters` contract, provide a separate tested migration for those saves; a definition version is not a save version.
