# Scanning a Game Project

## Finding what changed

**In git (preferred).**
1. With a `last_commit` in the sync record and `scan_mode` `incremental`: `git diff --name-status -M <last_commit> HEAD -- <data paths>`, plus `git status --porcelain` for uncommitted work (tell the user uncommitted files are included).
2. `A` is new, `M` changed, `D` removed, `R` renamed (the guide's stable id decides whether a rename is the same record).
3. If `last_commit` is not in the history (a rebase or a shallow clone), scan in full.

**Outside git, or for a full scan.** List the data paths from the engine guide, filtered by `sync.include` and `sync.exclude`. For each record you extract, hash what you would propose (SHA-256 of its name, description and attributes as JSON) and compare it with the entry's `hash`: equal means unchanged.

Keep a scan to the guide's data paths. Never read generated folders, caches, builds or dependencies.

## Turning files into records

- Follow the engine guide's **Extracting Records** section for what one record is (an asset, a row in a table, a scene).
- The record's sync key is the guide's **Stable IDs** value, so a moved or renamed file updates its existing Element instead of creating a new one.
- Respect `sync.content_types`: skip game data, scenes or entities that are switched off.
- Put each Element in a Category: `sync.category_map` first, then an existing Category whose name matches the folder or type, then, under `structural_changes: all`, a new Category named after it.
- Attributes are the record's design values (HP, damage, cost, speed), named the way the existing Attributes are when one fits. Do not turn every field into an Attribute: skip ids, references, colours, positions and engine settings.

## Matching against the design

1. Ask `find_by_sync_keys` about every key you found. A key recorded `linked` in the sync record that comes back `unknown` was deleted in Gamescrye: it is not new. Ask the user (stop tracking it, or propose it again) and never re-propose silently.
2. For `unknown` keys, search by name (`search_design`) before creating: a record made by hand in Gamescrye may already describe it. When one matches clearly, propose an update with that record's `id` and the `sync_key`, so the two become linked.
3. When a match is unclear, ask the user rather than guess. A clear match to an Element that is only designed so far (a spec file from a pull, no sync key yet) is the same case: ask once whether they are the same, and a yes links them.
4. A `linked` key whose source changed and whose `rev` also moved since the entry's is a conflict, not an update: `references/pulling.md` says how to ask.

## The summary

Before asking for the user's yes, show:
- counts of new, changed and removed Elements, Categories and Attributes (or every item under `full_list`);
- what was skipped and why (already pending, unchanged, excluded by settings);
- what a removal takes with it (from the preview's `effects`).

Keep the numbers for the `scan` field: files looked at, new, changed, removed, renamed and how long the scan took.
