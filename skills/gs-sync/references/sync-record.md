# The Sync Record

`.gamescrye/sync.json` remembers what was synced, so the next run looks only at what changed and a teammate's run does not propose the same thing again. Commit it with the code. Schema: `assets/schemas/sync.schema.json`; example: `assets/examples/sync.json`.

| Key | Meaning |
| --- | --- |
| `version` | `2`. A file without it is version 1 (below). |
| `engine` | The engine guide used (`unity`, `unreal`, `godot`, `gamemaker`, `construct3`, `generic`). |
| `guide_version` | The guide's `version` from `get_engine_guide`. When the server's guide is newer, rescan in full once. |
| `last_commit` | The commit the last scan read, or `null` outside git. |
| `last_synced_at` | When the last submission was made, in UTC. |
| `gdd_as_of` | The `as_of` of the last Gamescrye change read by a pull: where the next one resumes (`references/pulling.md`). |
| `entries` | One entry per sync key. |

Each entry: `type` (`element`, `category`, `attribute`), `id` (the Gamescrye record once known), `rev` (the Gamescrye revision it last matched), `source` (the file it came from), `spec` (its spec file from a pull), `hash` (SHA-256 of what you proposed for it), `state` and `proposal_id`.

## States

| State | Set when | Next run |
| --- | --- | --- |
| `pending` | You submitted it (`proposal_id` set) | Check `get_proposal` first; do not propose it again |
| `linked` | Applied, or `find_by_sync_keys` reports `linked` (`id` and `rev` set) | Propose an update only if the source changed; pull if Gamescrye's `rev` moved. `unknown` now means deleted in Gamescrye: ask |
| `declined` | A person declined, discarded or reverted it, or it expired | Propose again only if the source changed since |
| `missing` | The source is gone and `removals` is `mark_missing` | List it in the summary; drop the entry if the source returns as a new key |

## Updating it

- **After submitting:** add or update each accepted item's entry as `pending` with the `proposal_id`. Items in `skipped_pending` keep their entry.
- **Before scanning:** for each `proposal_id` still pending, call `get_proposal`. Its items carry `state` and, once applied, `record.id`: `applied` becomes `linked` with the id (and the `rev` from `find_by_sync_keys`), `declined`, `discarded`, `reverted` and `expired` become `declined`, `pending` stays.
- **After a scan:** set `last_commit` to `HEAD` (in git) and `guide_version`.
- **After a pull:** set `rev`, `spec` and `gdd_as_of` as `references/pulling.md` says.
- **Stop tracking** (the user's answer for a record deleted in Gamescrye): remove the entry and its spec file.
- The server remembers sync keys too: `find_by_sync_keys` is the source of truth when the record is missing, out of date or conflicted in git. Rebuild entries from it rather than guessing.

## Version 1 files

A record without `version` was written by kit 1.0.0 and has no `rev`, `spec` or `gdd_as_of`. It is valid as it stands. On the next run, take each linked entry's `rev` from `find_by_sync_keys` (the call that run makes anyway), write `"version": 2`, and keep everything else. Do not ask the user; do mention it in a sentence.
