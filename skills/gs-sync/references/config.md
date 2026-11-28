# Settings Files

Two files in `.gamescrye/`. Every setting has a default, so `{}` is a valid file and a missing setting means its default.

| File | Shared | Schema |
| --- | --- | --- |
| `.gamescrye/config.json` | Yes: commit it. Holds the project link, the sync settings and the preferences, so the team syncs the same way | `assets/schemas/config.schema.json` |
| `.gamescrye/config.local.json` | No, and optional: a personal override of the preferences, kept out of version control | `assets/schemas/config.local.schema.json` |

A key in `config.local.json` wins over the same key in `config.json`, which wins over the default. Folders made by kit 1.0.0 keep their preferences in `config.local.json` and keep working. Create the file, and add its line to `.gitignore`, only when the user asks for a setting "just for me"; Connect never touches `.gitignore`.

Examples: `assets/examples/config.json`, `assets/examples/config.local.json`.

## Team settings (`config.json`)

| Key | Options | Default | Meaning |
| --- | --- | --- | --- |
| `account_id`, `project_id` | Numbers | none | The linked project. Written by Connect; never guessed. |
| `sync.content_types.game_data` | `true`, `false` | `true` | Stats and tables: items, enemies, abilities. |
| `sync.content_types.scenes` | `true`, `false` | `true` | Scenes and levels. |
| `sync.content_types.entities` | `true`, `false` | `true` | Characters and objects, even without numbers. |
| `sync.include` | Glob patterns | `[]` | Only these paths. Empty: the engine guide's data paths. |
| `sync.exclude` | Glob patterns | `[]` | Never these paths, on top of the guide's ignore list. |
| `sync.structural_changes` | `all`, `elements_only` | `all` | `all` may propose creating or removing Categories and Attributes; `elements_only` proposes Elements only and puts them in existing Categories. |
| `sync.removals` | `propose`, `mark_missing`, `ignore` | `propose` | When a synced source is gone: propose deleting its record; or set its sync-record entry to `missing` and list it in the summary without proposing; or do nothing. |
| `sync.category_map` | `{ "folder or type": "Category" }` | `{}` | Put what is found under a folder or of a type in that Category. A mapped Category that does not exist is created only under `all`. |

## Preferences (`config.json`, or `config.local.json` for one person)

Top-level keys of `config.json`: the team's defaults. The same keys in `config.local.json` override them for one person.

| Key | Options | Default | Meaning |
| --- | --- | --- | --- |
| `offers` | `once_per_session`, `never` | `once_per_session` | Offer to sync after changing tracked game content. |
| `summary_detail` | `counts`, `full_list` | `counts` | What the summary before sending or writing shows. |
| `scan_mode` | `incremental`, `full` | `incremental` | Only what changed since the last sync, or everything. |
| `open_review` | `ask`, `always`, `never` | `ask` | After a submission, in an agent with a shell: offer to open the review link, open it without asking, or never offer. |

## Changing settings

- Map plain language to a key: "only sync game data" sets `game_data` true and the other content types false; "stop asking me about syncing" sets `offers` to `never`; "show me everything before you send" sets `summary_detail` to `full_list`.
- "Never open the review link for me" sets `open_review` to `never`; "just open it" sets it to `always`.
- A change to `config.json` affects everyone once it is committed: say so, since the user may want to commit it. A change "just for me" goes in `config.local.json`, with its `.gitignore` line.
- Write valid JSON with two-space indentation and keep keys you did not change.
