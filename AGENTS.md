# Agent instructions

These instructions apply to all of `application-personnages/`.

## Mandatory reading

Before planning or changing a feature, read all of these documents in full:

1. [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
2. [`docs/CYBERSECURITY.md`](docs/CYBERSECURITY.md)
3. [`docs/UX_UI_RULES.md`](docs/UX_UI_RULES.md)
4. [`docs/HARNESS_RULES.md`](docs/HARNESS_RULES.md)

Do not rely on summaries of these documents from earlier sessions. If a document conflicts with an explicit user request, follow the user and record the new decision.

## Decision logs

Each mandatory document ends with a decision log. After every change, review all four logs and update each affected log when the change:

- introduces, changes or removes behavior, architecture, data formats, dependencies, platform integration or workflow;
- changes a security boundary, risk, permission, input limit or data-retention behavior;
- changes user interaction, layout, accessibility, terminology or visual rules;
- changes tests, validation commands, build or release procedures, or verification expectations.

No entry is required when a change affects none of these concerns, such as a typo fix. Append entries; do not rewrite history. When a decision is replaced, add a new entry and mark the earlier entry as superseded.

```md
| Date | Decision | Reason | Consequences | Status |
```

Update `README.md` when user-visible behavior, setup or file formats change.

## RPG character definitions

- Load the [`rpg-character-def` skill](.github/skills/rpg-character-def/SKILL.md) before working on `.rpg_character_def` files or their schema, layout, import, rendering, or migration. If the skill cannot be invoked, read its `SKILL.md` directly.
- Update that skill in the same change whenever a feature changes definition content, capabilities, parsing, rendering, versioning, or migration.
- Use a string `X.Y.Z`: `X` is the format major and changes only for a breaking definition-system change; `Y` is for compatible sheet content changes; `Z` is for sheet corrections. `Y` and `Z` are per-definition and must not encode application releases.
- A breaking definition change must bump `X` and ship a tested migration from every previously supported format in the same change. Migrate on import without rewriting the source, validate the result, and preserve the definition's meaning. If shared changes also break existing `.rpg_characters` saves, migrate those separately.

## Working rules

- Keep changes focused and preserve existing behavior unless the user asks otherwise.
- Treat `.rpg_characters` and `.rpg_character_def` contents as untrusted input.
- Follow [`docs/HARNESS_RULES.md`](docs/HARNESS_RULES.md) for validation, and report what was not tested.
