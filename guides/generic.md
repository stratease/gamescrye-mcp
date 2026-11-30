---
engine: generic
version: "1.0.1"
minimum_skill_version: "1.0.0"
detect: []
data_globs: ["**/*.json", "**/*.csv", "**/*.yaml", "**/*.yml", "**/*.toml", "**/*.md", "docs/**/*"]
ignore_globs: [".git/**", ".gamescrye/**", "**/node_modules/**", "**/build/**", "**/dist/**", "**/bin/**", "**/obj/**", "**/*.min.*", "**/package-lock.json", "**/yarn.lock"]
id_source: path
---
# Generic Game Project

Use this guide when the game folder matches no engine guide: a custom engine, a framework (Phaser, LÖVE, Bevy, MonoGame, pygame), a tabletop design, or a folder of design documents. It tells you where to look, what to leave alone and how to keep each record linked to its source so later syncs update instead of duplicating.

## Detect

There is nothing to detect: this guide is the fallback. Before using it, check the engine guides' Detect sections (Unity, Unreal, Godot, GameMaker, Construct 3). If one matches, use that guide instead.

Tell the user which guide you are using and why, in one sentence.

## Where Design Data Lives

Look for files that describe the game rather than run it:

- **Data tables:** JSON, CSV, YAML or TOML files that list items, enemies, abilities, levels, quests, dialogue or stats. They often sit in `data/`, `assets/data/`, `content/`, `config/` or `resources/`.
- **Design documents:** Markdown or text files in `docs/`, `design/` or the folder root (a README that explains the game is a good overview, not a record).
- **Code constants:** enums or constant tables (`ItemType`, `EnemyStats`) when the game keeps its data in code. Read them; do not propose records for every class.

Ask the user before reading beyond the globs in this guide's frontmatter.

## What to Ignore

Never read or propose anything from:

- version control, dependency and build output folders (`.git`, `node_modules`, `build`, `dist`, `bin`, `obj`);
- lock files, minified files, generated code and binary assets (images, audio, models, fonts);
- secrets and environment files (`.env`, keys, credentials). If you meet one, do not quote it;
- `.gamescrye/`, which holds the sync's own settings and record.

## Stable IDs

Each record you propose carries a `sync_key`, so the next sync finds it again even after a rename.

- A data row with its own ID field (`id`, `key`, `slug`, `uid`): `{relative file path}#{id}`, for example `data/enemies.json#goblin`.
- A file that is one record: its relative path, for example `docs/factions/harbor-guild.md`.
- A code constant: `{relative file path}#{ConstantName}`.

Use forward slashes and the path from the game folder's root. Never use a display name as the key: names change.

When a file moves, git reports the rename (`git diff --name-status -M`); keep the old key and record the new path in `.gamescrye/sync.json`.

## Extracting Records

Map the game's data onto Gamescrye's three record types:

- **Element:** one thing in the game (an enemy, an item, a level, a character, a quest). Its name is the display name; its description says what it is and how it plays, in Gamescrye Markdown.
- **Category:** a kind of thing (Enemies, Weapons, Levels). Use the project's existing Categories from `get_project_overview` first; propose a new one only when nothing fits, and only when the user's settings allow structural changes.
- **Attribute:** a named value on an Element (Health, Damage, Cost). Use an existing Attribute name when one means the same thing; numbers and short text only.

Describe the game as a designer would. Do not paste code, file paths or raw JSON into descriptions.

## Limits

- Propose a scan's changes in one submission (up to 1,000 items); when it is refused as too large, narrow the scan.
- Summaries describe what changes, by count, before you submit. Wait for the user's yes.
- When a file is unclear, ask the user rather than guessing what it means.
