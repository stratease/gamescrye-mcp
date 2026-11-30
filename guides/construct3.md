---
engine: construct3
version: "1.0.1"
minimum_skill_version: "1.0.0"
detect: ["project.c3proj"]
data_globs: ["objectTypes/*.json", "families/*.json", "layouts/*.json", "files/*.json", "files/*.csv"]
ignore_globs: ["export/**", "**/*.c3proj.bak", "**/*.c3p", "images/**", "sounds/**", "music/**", "eventSheets/**", "scripts/**"]
id_source: construct_name
---
# Construct 3 Project

Use this guide for a Construct 3 project saved as a folder (File, Save As, Project folder) with a `project.c3proj` file. It tells you where design data lives, what to leave alone, and how to key each record by its kind and name.

## Detect

The folder is a Construct 3 project when `project.c3proj` is in its root. Look in the folder you were started in first, then one level down. If you find more than one, ask the user which to sync.

A single `.c3p` file is a zip archive of the same project. You cannot scan it. Ask the user to save as a project folder.

## Where Design Data Lives

Everything is JSON, one file per thing, in a folder named for its kind.

- **Object types (`objectTypes/<Name>.json`).** The things in the game: a Goblin sprite, an Iron Sword, a Button. The file has `name`, `plugin-id` (the kind of object: `Sprite`, `Text`, `TiledBackground`, `Tilemap`) and `instanceVariables`, the object's named values with their `initialValue`. Instance variables are the best Attribute source.
- **Families (`families/<Name>.json`).** A named group of object types that share instance variables and behaviors. They map to Categories: `Enemies` holds Goblin and Orc.
- **Layouts (`layouts/<Name>.json`).** A level or screen. One Element per layout that is a place in the game. Do not list the instances inside it.
- **Project files (`files/*.json`, `files/*.csv`).** Tables the game loads (`files/items.json`). Read them like the generic guide's data tables.

`project.c3proj` lists every object type, family and layout, and its project settings. Read it to find the names, not as a record. Event sheets (`eventSheets/*.json`) hold logic; read one only when a number you need is set there, and never propose a record per event.

Ask the user before reading beyond the globs in this guide's frontmatter.

## What to Ignore

Never read or propose anything from:

- `export/` and any exported build;
- backups (`project.c3proj.bak`, `*.c3p`);
- images, sounds, music and fonts (the `images/`, `sounds/` and `music/` folders): art and audio, not design data. Object types named only for decoration (a `Cloud`, a `Tile`) are not worth a record;
- `scripts/`: JavaScript files, hints at most;
- `.gamescrye/`, which holds the sync's own settings and record.

## Stable IDs

The `sync_key` of an Element is its **kind and name**: `objectTypes/Goblin`, `layouts/Harbor`. The name is the `name` value in the JSON, which is also the file's name. Construct uses names as its ids.

A rename in the editor changes the name, so it changes the key: a renamed object type looks like a removal plus a new Element. Tell the user this when you see a removal and a new record of the same kind with matching values, and keep the old key if the user says it was a rename.

For a row in a project file with its own id, use the generic rule: `{relative file path}#{id}`.

Categories and Attributes have no key in the project. Their keys are `category:{Name}` and `attribute:{Name}`, for example `category:Enemies` and `attribute:Health`.

## Extracting Records

- **Element:** one object type or layout that is a thing in the game. The name is the object's name in words (`IronSword` is "Iron Sword"). The description is a designer's summary; write one from the instance variables and say you wrote it.
- **Category:** a family the object belongs to (`families/Enemies.json` lists `Goblin` under `members`), and never the `plugin-id` (`Sprite` is a kind of object, not a group in the game). When there is no family, ask the user or leave the Element uncategorized. Check the project's existing Categories first.
- **Attribute:** numeric and short text instance variables that are design values: `Health`, `Damage`, `Cost`, `Speed`. Use the variable's `desc` as the Attribute's description when it has one. Skip booleans that only switch engine behavior, ids, colours, positions and sizes.

Describe the game as a designer would. Do not paste JSON or file paths into descriptions.

## Limits

- Construct uses names as ids. Renaming an object type, family or layout changes its sync key.
- Values set in event sheets or in a layout's instance overrides are not read. Only the object type's own `initialValue` is.
- A `.c3p` archive and a cloud-only project cannot be scanned.
- Propose a scan's changes in one submission (up to 1,000 items); when it is refused as too large, narrow the scan.
- Summaries describe what changes, by count, before you submit. Wait for the user's yes.
