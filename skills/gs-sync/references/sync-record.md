# The Sync Record

`.gamescrye/sync.json` remembers what was synced, so the next scan looks only at what changed and a teammate's scan does not propose the same thing again. Commit it with the code. Schema: `assets/schemas/sync.schema.json`; example: `assets/examples/sync.json`.

| Key | Meaning |
| --- | --- |
| `engine` | The engine guide used (`unity`, `unreal`, `godot`, `gamemaker`, `construct3`, `generic`). |
| `guide_version` | The guide's `version` from `get_engine_guide`. When the server's guide is newer, rescan in full once. |
| `last_commit` | The commit the last scan read, or `null` outside git. |
| `last_synced_at` | When the last submission was made, in UTC. |
| `entries` | One entry per sync key. |

Each entry: `type` (`element`, `category`, `attribute`), `id` (the Gamescrye record once known), `source` (the file it came from), `hash` (SHA-256 of what you proposed for it), `state` and `proposal_id`.

## States

| State | Set when | Next scan |
| --- | --- | --- |
| `pending` | You submitted it (`proposal_id` set) | Check `get_proposal` first; do not propose it again |
| `linked` | Applied, or `find_by_sync_keys` reports `linked` (`id` set) | Propose an update only if the source changed |
| `declined` | A person declined or discarded it, or it expired | Propose again only if the source changed since |
| `missing` | The source is gone and `removals` is `mark_missing` | List it in the summary; drop the entry if the source returns as a new key |

## Updating it

- **After submitting:** add or update each accepted item's entry as `pending` with the `proposal_id`. Items in `skipped_pending` keep their entry.
- **Before scanning:** for each `proposal_id` still pending, call `get_proposal`. Its items carry `state` and, once applied, `record.id`: `applied` becomes `linked` with the id, `declined`, `discarded` and `expired` become `declined`, `pending` stays.
- **After a scan:** set `last_commit` to `HEAD` (in git) and `guide_version`.
- The server remembers sync keys too: `find_by_sync_keys` is the source of truth when the record is missing, out of date or conflicted in git. Rebuild entries from it rather than guessing.
