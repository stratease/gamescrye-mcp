---
engine: gamemaker
version: "1.0.1"
minimum_skill_version: "1.0.0"
detect: ["*.yyp"]
data_globs: ["objects/*/*.yy", "rooms/*/*.yy", "datafiles/**/*.json", "datafiles/**/*.csv", "scripts/**/*.gml"]
ignore_globs: ["options/**", "output/**", "**/*.resource_order", "**/*.yyp.bak", ".git/**", "tilesets/**", "sprites/**", "sounds/**", "fonts/**", "shaders/**"]
id_source: gamemaker_name
---
# GameMaker Project

Use this guide for a GameMaker project (the 2.3+ folder format, with a `.yyp` file). It tells you where design data lives, what to leave alone, and how to key each record by the resource's name and folder.

## Detect

The folder is a GameMaker project when its root holds a `*.yyp` file. Look in the folder you were started in first, then one level down. If you find more than one, ask the user which to sync.

The old `.gmx` and `.project.gmx` format is not supported by this guide. Tell the user if you find one.

## Where Design Data Lives

Each resource has its own folder named after it, holding a `.yy` file. A `.yy` file is JSON with trailing commas, so a strict JSON parser rejects it: read it as text, or strip the trailing commas first.

- **Objects (`objects/<name>/<name>.yy`).** Enemies, items, NPCs and other things that exist in rooms. The file has `name`, `parent` (the folder the object sits in inside the IDE, such as `Enemies`) and `properties` (variable definitions with a `name` and a default `value`). Read those as Attribute candidates. The object's event code (`Create_0.gml`) can set values too (`hp = 30;`): read the Create event for numbers when `properties` is empty.
- **Rooms (`rooms/<name>/<name>.yy`).** A room is a level or an area. One Element per room that is a place in the game. Do not list the instances inside it.
- **Data files (`datafiles/`).** JSON and CSV tables the game loads at run time (`datafiles/items.json`). Read them like the generic guide's data tables.
- **Scripts (`scripts/<name>/<name>.gml`).** Hints only: an enum or a constants table (`enum ItemType`, `global.weapons = {…}`) when the game keeps its data in code. Do not propose a record per function.

The `.yyp` file lists every resource and the IDE folder tree. Read it to see the folder (`Enemies`) a resource sits in, not as a record.

Ask the user before reading beyond the globs in this guide's frontmatter.

## What to Ignore

Never read or propose anything from:

- `options/` (platform settings), build output (`output/`), and `*.resource_order` files: generated or per-platform;
- sprites, sounds, fonts, shaders, tile sets, paths and timelines, which are art and engine resources rather than design data (the glob list leaves them out);
- images and audio files inside any folder;
- `.gamescrye/`, which holds the sync's own settings and record.

## Stable IDs

The `sync_key` of an Element is the resource's **type folder and name**: `objects/obj_goblin`, `rooms/rm_harbor`. The name is the `%Name` (and `name`) value at the top of its `.yy` file, which is also its folder's name. GameMaker requires resource names to be unique and stable.

Renaming a resource in the IDE moves its folder, so a rename looks like a removal plus a new Element. They are rare. If git or the user tells you it was a rename, keep the old key and say so in the summary.

For a row in a data file with its own id, use the generic rule: `{relative file path}#{id}`, for example `datafiles/items.json#iron_sword`.

Categories and Attributes have no name of their own in the project. Their keys are `category:{Name}` and `attribute:{Name}`, for example `category:Enemies` and `attribute:Health`.

## Extracting Records

- **Element:** one object or room that is a thing in the game. The name is the resource name without its prefix, in words (`obj_goblin` is "Goblin", `rm_harbor` is "Harbor"). The prefixes `obj_`, `rm_`, `spr_`, `scr_` and `snd_` are conventions, so check the project's own. The description is a designer's summary; write one from the values and say you wrote it.
- **Category:** the object's IDE folder from `parent` (`Enemies`), or the object's parent object when it has one. Check the project's existing Categories first.
- **Attribute:** numeric and short text properties that are design values: `hp`, `damage`, `cost`, `speed`. Name them in words (`hp` is "Health" when the project's Attributes call it that). Skip ids, resource references, colours, positions and depth.

Describe the game as a designer would. Do not paste `.yy` text, GML or file paths into descriptions.

## Limits

- Values set in code at run time cannot be known without reading the GML. Read the Create event only for plain assignments of numbers and text.
- Instance overrides inside a room are not read; the object's own values are.
- A resource's name stays its key, but its folder can change in the IDE without touching the key.
- Propose a scan's changes in one submission (up to 1,000 items); when it is refused as too large, narrow the scan.
- Summaries describe what changes, by count, before you submit. Wait for the user's yes.
