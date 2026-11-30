---
engine: godot
version: "1.0.1"
minimum_skill_version: "1.0.0"
detect: ["project.godot"]
data_globs: ["**/*.tres", "**/*.tscn", "**/*.gd", "**/*.json", "**/*.csv"]
ignore_globs: [".godot/**", ".import/**", "**/*.import", "**/export_presets.cfg", "builds/**", "build/**", ".git/**", "addons/**"]
id_source: godot_uid
---
# Godot Project

Use this guide for a Godot project (Godot 3 and 4). It tells you where design data lives, what Godot generates that you must not read, and how to keep every record tied to the resource's `uid` so a rename or move updates the record instead of duplicating it.

## Detect

The folder is a Godot project when `project.godot` is in its root. Look in the folder you were started in first, then one level down. If you find more than one, ask the user which to sync.

`config/features` in `project.godot` lists the version (`"4.2"`). Godot 4 writes a `uid` on every resource and scene; Godot 3 and older Godot 4 files may not have one (see Stable IDs).

## Where Design Data Lives

- **Resources (`.tres`).** Text files that hold one custom `Resource`: an enemy, an item, an ability. After the header, the `[resource]` section lists its properties (`health = 30`). This is the best source.
- **Scenes (`.tscn`).** Text files for a level, an area or a prefab-like scene. One Element per scene that is a place or a reusable thing in the game (`harbor.tscn`). Do not list the nodes inside it.
- **GDScript (`.gd`).** Hints only. A script's `@export` variables (`@export var health := 30`) and `class_name` tell you which fields a resource has and what they mean (a `##` doc comment is a good description). Do not propose records from scripts, except a constants table or enum when the game keeps its data in code.
- **JSON and CSV.** Some projects keep tables outside resources (`res://data/items.json`). Read them like the generic guide's data tables.

Prefer folders named `data`, `resources`, `config`, `items`, `enemies` or `levels`. The `addons/` folder holds third-party plugins: skip it.

Ask the user before reading beyond the globs in this guide's frontmatter.

## What to Ignore

Never read or propose anything from:

- `.godot/` (Godot 4's cache) and `.import/` (Godot 3's), and every `*.import` file next to an asset: import settings and generated copies;
- `export_presets.cfg` and export output folders (`builds/`, `build/`);
- `addons/`: third-party plugins;
- binary assets: images, audio, models, fonts, `.scn` and `.res` (binary scene and resource files);
- `.gamescrye/`, which holds the sync's own settings and record.

A binary `.res` or `.scn` can hold design data. If the project uses them heavily, tell the user and ask whether to switch the format to text.

## Stable IDs

The `sync_key` of an Element is the file's **UID**: the `uid="uid://…"` value in the first line of the `.tres` or `.tscn`.

```
[gd_resource type="Resource" script_class="EnemyData" load_steps=2 format=3 uid="uid://c8q4n2x7vkm1d"]
```

Use the whole value, `uid://c8q4n2x7vkm1d`, exactly as written. Godot keeps the UID when the file is renamed or moved, so the record follows the file.

A file without a `uid` in its header (Godot 3 projects, and Godot 4 files not yet saved by the 4.x editor) has no UID. For those, use the `res://` path: the path from the project root with `res://` in front, for example `res://data/legacy_potion.tres`. Tell the user these keys change when the file moves, and that opening and saving the project in Godot 4 adds UIDs.

Categories and Attributes have no UID. Their keys are `category:{Name}` and `attribute:{Name}`, for example `category:Enemies` and `attribute:Health`.

Do not use `[ext_resource … id="1_abc"]` ids: they are local to one file.

## Extracting Records

- **Element:** one `.tres` resource or one scene that is a thing in the game. The name is the `display_name` (or `name`) property when there is one, else the file name in words (`iron_sword` is "Iron Sword"). The description is a designer's summary from the property or the script's doc comment; if there is none, write a short one and say so.
- **Category:** the property that groups resources (`category`, `type`, `faction`) or, when there is none, the folder (`data/enemies/` is Enemies). Check the project's existing Categories first.
- **Attribute:** numeric and short text properties that are design values: `health`, `damage`, `cost`, `speed`. Skip `script`, `ExtResource(…)` and `SubResource(…)` references, colours, vectors, node paths and anything that is only engine setup.

Describe the game as a designer would. Do not paste `.tres` text, UIDs or `res://` paths into descriptions.

## Limits

- Properties a resource leaves at their default are not written to the `.tres`. A missing `health` can mean "the script's default"; read the `@export` line in the script if the value matters, and say when you could not find it.
- Binary `.res` and `.scn` files cannot be read.
- Data built at runtime or stored in a database is not visible here. Ask the user where it lives.
- Propose a scan's changes in one submission (up to 1,000 items); when it is refused as too large, narrow the scan.
- Summaries describe what changes, by count, before you submit. Wait for the user's yes.
