---
engine: unity
version: "1.0.1"
minimum_skill_version: "1.0.0"
detect: ["ProjectSettings/ProjectVersion.txt", "Assets/**/*.meta"]
data_globs: ["Assets/**/*.asset", "Assets/**/*.prefab", "Assets/**/*.unity", "Assets/**/*.json", "Assets/**/*.csv"]
ignore_globs: ["Library/**", "Temp/**", "Logs/**", "obj/**", "Build/**", "Builds/**", "UserSettings/**", ".vs/**", "**/*.csproj", "**/*.sln"]
id_source: unity_guid
---
# Unity Project

Use this guide for a Unity project. It tells you where the design data lives, what Unity generates that you must not read, and how to keep every record tied to its asset's GUID so a rename or a move updates the record instead of duplicating it.

## Detect

The folder is a Unity project when `ProjectSettings/ProjectVersion.txt` exists, or when `Assets/` holds `.meta` files. Look in the folder you were started in first, then one level down: a repository often keeps the project in a subfolder (`game/`, `Client/`). If you find more than one project, ask the user which to sync.

`ProjectVersion.txt` names the editor version (`m_EditorVersion`). You do not need it, but mention it in your one-line summary of what you found.

## Where Design Data Lives

- **ScriptableObject assets (`.asset`).** The usual home of game data: one file per enemy, item, ability or level. They are YAML text. The file holds one `MonoBehaviour` block with `m_Name` (the asset name), `m_Script` (a reference to the C# class that defines the data) and then the class's serialized fields, such as `health: 30`.
- **Prefabs (`.prefab`).** A game object with its components. Useful when an enemy or item exists only as a prefab: read the object name and the numeric fields on its custom components. Ignore transforms, renderers, colliders and other engine components.
- **Scenes (`.unity`).** One Element per scene that is a level or area (a `Harbor.unity` is a place in the game). Do not list the objects inside a scene.
- **JSON and CSV in `Assets/`.** Some projects keep tables there (`Assets/Data/items.json`). Read them like the generic guide's data tables.
- **C# files.** Do not parse them for records. Read a class only to learn what a serialized field means (`[Tooltip("…")]` text is a good description) or to see an enum of item types.

Prefer a folder named `Data`, `ScriptableObjects`, `Resources`, `Config` or `Content` over the rest of `Assets/`. Packages under `Assets/Plugins/`, `Assets/ThirdParty/` and `Assets/TextMesh Pro/` are third-party: skip them.

Ask the user before reading beyond the globs in this guide's frontmatter.

## What to Ignore

Never read or propose anything from:

- `Library/`, `Temp/`, `Logs/`, `obj/`, `Build/`, `Builds/`, `UserSettings/` and `.vs/`: generated or personal to one machine;
- `*.csproj` and `*.sln`: generated project files;
- binary assets: textures, models, audio, fonts, animation clips, `.dll`, `.unitypackage`;
- `.meta` files as content. They hold import settings. You read exactly one thing from them: the `guid`;
- `.gamescrye/`, which holds the sync's own settings and record.

If an `.asset` file is not text (it starts with bytes rather than `%YAML`), the project uses binary serialization. Skip those files and tell the user.

## Stable IDs

The `sync_key` of an Element is the asset's **GUID**: the 32 hex characters on the `guid:` line of the asset's sibling `.meta` file (`Goblin.asset` has `Goblin.asset.meta`).

```
fileFormatVersion: 2
guid: 3f1c9a7e5b2d4c60a8e1f4b7d9c20a11
```

Use that value exactly as written, in lower case. Unity keeps the GUID when an asset is renamed or moved, so the record follows the file.

Two traps:
- The `guid` inside `m_Script: {fileID: …, guid: …}` is the **script's** GUID, shared by every asset of that type. Never use it.
- A copied `.meta` can duplicate a GUID. If two assets share one, tell the user and propose neither.

Categories and Attributes have no GUID. Their keys are `category:{Name}` and `attribute:{Name}`, with the name as the project shows it, for example `category:Enemies` and `attribute:Health`.

A scene or prefab uses its own `.meta` GUID the same way. A new asset whose `.meta` does not exist yet (not opened in the editor) has no key: skip it and tell the user to open the project in Unity once.

## Extracting Records

- **Element:** one asset, prefab or scene that is a thing in the game. The name is `displayName` (or `m_Name` split into words: `IronSword` is "Iron Sword"). The description is a designer's summary from `description`-like text fields. If there is none, write a short one from the values and say you wrote it.
- **Category:** the field that groups assets (`category`, `type`, `faction`) or, when there is none, the asset's folder (`Assets/Data/Enemies/` is Enemies). Check the project's existing Categories first.
- **Attribute:** numeric and short text fields that are design values: `health`, `damage`, `cost`, `speed`, `cooldown`. Skip ids, references (`{fileID: …}`), colours, positions, flags for the editor and anything Unity serializes for itself (`m_ObjectHideFlags`, `m_Enabled`).

Fields in an `.asset` file are named as in the C# class, usually `camelCase` or `m_camelCase`. Turn them into a designer's name (`maxHealth` becomes "Max Health").

Describe the game as a designer would. Do not paste YAML, GUIDs or file paths into descriptions.

## Limits

- You read only text-serialized YAML assets. If the project uses Force Text off (binary), nothing is readable.
- Values set on a prefab instance inside a scene are overrides; read the base prefab, not the override list.
- Data held only in code, in a database or in an Addressables catalog is not visible here. Ask the user where it lives.
- Propose a scan's changes in one submission (up to 1,000 items); when it is refused as too large, narrow the scan.
- Summaries describe what changes, by count, before you submit. Wait for the user's yes.
