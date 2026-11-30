# Building a Proposal

`submit_proposal` and `preview_proposal` take the same items; `submit_proposal` also takes an `idempotency_key`. Preview first: it reports exactly what submit would, saves nothing and does not count toward the plan's daily limit.

## The call

| Field | Notes |
| --- | --- |
| `project_id` | From the config. |
| `idempotency_key` | A new random id (8 to 100 characters, such as a UUID) per submission. Reuse it only to retry the same submission after a timeout: the server then returns the first answer. |
| `origin` | `scan`, `conversation` or `offer`. |
| `summary` | One line for the reviewer (300 characters at most), such as "Sync of 3 new enemies and 2 stat changes". |
| `engine` | Required when any item has a `sync_key`. |
| `client` | `skill_version`, `guide_version`, and `invoked_via` (`command` for a slash command, an MCP prompt or the skill named by the user, such as `$gs-sync`; `plain` otherwise). |
| `scan` | For a scan: `mode` and the counts `files`, `new`, `changed`, `removed`, `renamed`, `duration_ms`. Counts only, never names or paths. |
| `items` | 1 to 200. |

## Items

Every item has a `ref` that is unique in the submission (use the sync key or a short name), an `action` (`create`, `update`, `delete`) and a `type` (`element`, `category`, `attribute`).

- **Create:** `name` is required. An Element may have `description`, `categories` (each `{ "id": 4 }` for an existing Category or `{ "ref": "monsters" }` for one created in the same submission) and `attributes` (`[{ "name": "HP", "value": "200" }]`; an Attribute name that does not exist yet is created with it).
- **Update:** `id` and `base_rev` (the `rev` you read) are required. Send only what changes: `name`, `description` (with `description_mode` `replace` or `append`), `add_categories`, `remove_categories`, `attributes` (set by name) and `remove_attributes` (names).
- **Delete:** `id` and `base_rev`. Deleting a Category or Attribute also removes its links or values; the preview's `effects` says how many, and the summary should too.
- **`sync_key`:** the engine's stable id for what the item came from (255 characters at most). The server binds it to the record when the proposal is applied, so the next scan finds it with `find_by_sync_keys`.

Descriptions are Gamescrye Markdown: paragraphs, `#` and `##` headings (deeper ones become `##`), `**bold**`, `*italic*`, `` `code` ``, quotes and bulleted or numbered lists. Links keep only their text. Write descriptions for a designer, not as code comments.

## Example

```json
{
  "project_id": 345,
  "idempotency_key": "6f0c5e7e-2c1b-4f2a-9d55-3f1f3c0e8a10",
  "origin": "scan",
  "summary": "Sync: 1 new enemy, 1 stat change",
  "engine": "unity",
  "client": { "skill_version": "1.3.0", "guide_version": "1.0.0", "invoked_via": "command" },
  "scan": { "mode": "incremental", "files": 2, "new": 1, "changed": 1, "removed": 0, "renamed": 0, "duration_ms": 5400 },
  "items": [
    { "ref": "troll", "action": "create", "type": "element", "name": "Troll", "sync_key": "7a1b2c3d4e5f60718293a4b5c6d7e8f9",
      "description": "Slow, heavy melee enemy.", "categories": [{ "id": 40 }], "attributes": [{ "name": "HP", "value": "350" }] },
    { "ref": "goblin", "action": "update", "type": "element", "id": 812, "base_rev": "7.3c1f0a9b2e4d",
      "sync_key": "9f2c4d1e8a7b6c5d4e3f2a1b0c9d8e7f", "attributes": [{ "name": "HP", "value": "60" }] }
  ]
}
```

## What comes back

- Saved: `proposal_id`, `review_url`, `counts`, `accepted` (refs) and `skipped_pending` (refs already waiting for review, with their proposal).
- Refused: nothing is saved. See the refusal table in SKILL.md. `invalid_items` lists every problem at once, each with its `ref`.
- Limits: 1,000 items, 400 creates and 1,000 changes in all (links and values count) per submission. One run is one submission; `too_many_changes` means narrow the run.
