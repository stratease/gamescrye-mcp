---
engine: unreal
version: "1.0.1"
minimum_skill_version: "1.0.0"
detect: ["*.uproject"]
data_globs: ["Config/*.ini", "Content/**/*.csv", "Content/**/*.json", "Content/**/*.uasset", "Content/**/*.umap"]
ignore_globs: ["Binaries/**", "Intermediate/**", "Saved/**", "DerivedDataCache/**", ".vs/**", "Build/**", "**/*.sln"]
id_source: unreal_path
---
# Unreal Engine Project

Use this guide for an Unreal Engine project. Most Unreal design data is in binary assets you cannot read, so this guide leans on text exports and on asset names and paths. It tells you what to read, what to leave alone, and how to key each record by its Unreal object path.

## Detect

The folder is an Unreal project when its root holds a `*.uproject` file. Look in the folder you were started in first, then one level down. If you find more than one, ask the user which to sync.

The `.uproject` file is JSON. `EngineAssociation` names the engine version. Do not edit it.

## Where Design Data Lives

- **DataTable and CurveTable exports (`.csv`, `.json`).** Designers often export tables from the editor and keep the export in the repository next to the asset (`Content/Data/DT_Enemies.csv`). The first column of a DataTable CSV is the row name (the header cell is `---`); the other columns are the fields. One row is usually one Element. This is the best source.
- **Config files (`Config/*.ini`).** `DefaultGame.ini` and `DefaultGameplayTags.ini` hold gameplay settings and tags. Read numeric balance values (`PlayerMaxHealth=100`) as Attribute hints, and gameplay tags (`Enemy.Goblin`) as Category hints. Do not read engine, input, platform or rendering settings.
- **Asset names and paths (`.uasset`, `.umap`).** These files are binary. Never parse or print their contents. The file's name and folder alone are useful: `Content/Items/BP_IronSword.uasset` tells you there is an item called "Iron Sword", and the prefix tells you what kind of asset it is (`BP_` Blueprint, `DT_` DataTable, `DA_` Data Asset, `WBP_` widget, `M_` material). Propose an Element from a name only for a Blueprint or Data Asset that is a thing in the game, and say in its description that the values were not readable.
- **Levels (`.umap`).** Binary. Use the name and folder only; one Element per level that is a place in the game.

Source code (`Source/**/*.h`) is not a data source. Read a header only to learn what a table's columns mean.

Ask the user before reading beyond the globs in this guide's frontmatter.

## What to Ignore

Never read or propose anything from:

- `Binaries/`, `Intermediate/`, `Saved/`, `DerivedDataCache/`, `Build/` and `.vs/`: generated, cached or personal to one machine;
- `*.sln` and other generated project files;
- the contents of `.uasset` and `.umap` files: binary and not for parsing;
- engine content and plugins you did not write (`Plugins/`, and any `Content/` folder named for a marketplace pack such as `StarterContent`, `ThirdPerson`, `Megascans`);
- `.gamescrye/`, which holds the sync's own settings and record.

## Stable IDs

The `sync_key` of an Element is its Unreal **object path**: the asset's location under `Content/`, with `Content/` replaced by `/Game/` and the extension removed.

```
Content/Items/BP_IronSword.uasset  →  /Game/Items/BP_IronSword
Content/Data/DT_Enemies.csv        →  /Game/Data/DT_Enemies
```

A row of a DataTable (an exported CSV or JSON) adds a colon and the **row name** to the table's path: `/Game/Data/DT_Enemies:Goblin`. The row name is the first column of the CSV, or the `Name` field of the JSON row. Use it exactly as written.

A rename or move in the editor changes the path, and Unreal leaves a redirector. So a renamed asset looks like a removal plus a new Element. If git or the user tells you it was a rename, keep the old key and say so in the summary.

Categories and Attributes have no path. Their keys are `category:{Name}` and `attribute:{Name}`, for example `category:Enemies` and `attribute:Health`.

## Extracting Records

- **Element:** one DataTable row, or one Blueprint or Data Asset (by name) that is a thing in the game. The name is the row's display-name column when there is one, else the row name or asset name without its prefix, in words (`BP_IronSword` is "Iron Sword").
- **Category:** a column that groups rows (`Category`, `Type`, `Faction`), a gameplay tag's first segment, or the asset's folder (`Content/Items/` is Items). Check the project's existing Categories first.
- **Attribute:** numeric and short text columns that are design values: `Health`, `Damage`, `Cost`, `Speed`. Skip asset references (`/Game/…` paths), colours, vectors, soft-object pointers and engine settings.

Describe the game as a designer would. Do not paste CSV rows, object paths or INI lines into descriptions.

## Limits

- Anything stored only in `.uasset` or `.umap` files is out of reach: Blueprint defaults, Data Asset values, curves, level contents. Say so in the summary and ask the user for a text export when the values matter (Content Browser: right-click a DataTable, Export as CSV or JSON).
- When the Unreal editor MCP server is available in this session, it can read what binary assets hold. Use it for those values and ask the user before relying on it, because it needs the editor open.
- A table's path is derived from the export's location. If the user keeps exports outside `Content/`, ask where the matching asset lives.
- Propose a scan's changes in one submission (up to 1,000 items); when it is refused as too large, narrow the scan.
- Summaries describe what changes, by count, before you submit. Wait for the user's yes.
