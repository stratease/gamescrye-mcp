# The Gamescrye MCP server

Gamescrye's MCP server lets an agent read a project's game design document (GDD) and propose changes to it. It never changes the GDD by itself. Each proposal waits on the project's **Pending Changes** page until the person who connected the agent reviews it and applies it, or discards it.

| | |
| --- | --- |
| URL | `https://app.gamescrye.com/mcp` |
| Transport | Streamable HTTP, `POST` only. Every answer is one `application/json` response; there are no streams and no sessions |
| Protocol | MCP `2026-07-28` (`server/discover`), plus `2025-11-25` and `2025-06-18` (`initialize`) on the same URL |
| Sign-in | OAuth 2.1 with PKCE, as a Gamescrye user |
| Tools | 11 ([tools.md](tools.md)). Ten read, and `submit_proposal` is the only one that writes |
| Prompts | `connect`, `settings`, `status`, `pull`, `push` and `sync`, the plugin's commands as MCP prompts. Each takes one optional `request` argument, the text you would type after the command |
| Resources | Elements, as `gamescrye://projects/{project_id}/elements/{element_id}` (`text/markdown`) |

## Connecting

- **Claude Code:** install the plugin ([README](../README.md#install)), or add the server alone with `claude mcp add --transport http gamescrye https://app.gamescrye.com/mcp`. Then run `/mcp` to sign in.
- **claude.ai and Claude Desktop:** Settings, Connectors, Add Custom Connector, with the URL above.
- **Codex:** `codex mcp add gamescrye --url https://app.gamescrye.com/mcp`, which signs in at once; `codex mcp login gamescrye` signs in again.
- **Gemini CLI:** the kit's extension (`gemini extensions install https://github.com/stratease/gamescrye-mcp`), or `gemini mcp add --scope user --transport http gamescrye https://app.gamescrye.com/mcp`. Then `/mcp auth gamescrye`.
- **Antigravity CLI:** the kit's plugin (`agy plugin install https://github.com/stratease/gamescrye-mcp`), or the URL under `mcpServers` in `~/.gemini/config/mcp_config.json`.
- **Any other MCP client:** add the URL as an HTTP server. A client that speaks OAuth finds everything it needs from the server's first `401`.

The MCP server is being rolled out account by account. Until it is on for your account, `/mcp` answers 404.

### Client compatibility

| Client | Registers by | Callback | Uses the skill as | Checked |
| --- | --- | --- | --- | --- |
| Claude Code | Metadata document | A loopback address on any port | `/gamescrye:sync` and the other plugin commands | Sign-in by hand; the skill in an opt-in evaluation |
| claude.ai, Claude Desktop | Metadata document | Claude's HTTPS callback | The server's prompts | By hand |
| Codex (0.169) | Metadata document `https://chatgpt.com/oauth/codex/client.json`; dynamic registration with `--oauth-client-registration dcr` | `http://127.0.0.1:<port>/callback`, or the address pasted back with `--no-browser` | `$gs-sync` | Automated against a local server: sign-in both ways, refresh, tool list and a tool call |
| Gemini CLI | Dynamic registration (per its docs) | `http://localhost:<port>/oauth/callback` (per its docs) | The skill, by name or by asking | Gemini CLI 0.71.1 validates and installs the extension and finds the server and the skill; sign-in not yet checked |
| Antigravity CLI | Metadata document (per its docs) | Antigravity's HTTPS callback (per its docs) | `/gs-sync` | Not yet |

The server needs nothing client-specific: every client above uses the same discovery, the same consent page and the same token rules.

## Sign-in

The server is an OAuth 2.1 protected resource, and Gamescrye is its authorization server.
1. A request without a token gets `401` with `WWW-Authenticate: Bearer resource_metadata="https://app.gamescrye.com/.well-known/oauth-protected-resource/mcp"`.
2. That document names the authorization server, whose metadata is at `/.well-known/oauth-authorization-server`.
3. The client identifies itself in one of two ways. It can use an HTTPS `client_id` that serves a Client ID Metadata Document (Claude and Codex do this), or it can register at `POST /oauth/register` (RFC 7591). Clients are public: there are no client secrets.
4. The browser opens `/oauth/authorize` with PKCE `S256`. Gamescrye's Connect page shows the person what the agent asks for. If they belong to several accounts, they also choose which ones the agent may reach.
5. The client exchanges the code at `POST /oauth/token` with `resource=https://app.gamescrye.com/mcp`. Access tokens last 60 minutes, and refresh tokens last 30 days, rotating on every use.

**Scopes.** `mcp:read` reads the person's accounts, projects and design records. `mcp:write` submits proposals. A token without `mcp:write` does not see `submit_proposal`.

**Redirects** are HTTPS, or `http` on `localhost`, `127.0.0.1` or `[::1]`, on any port. That covers local agents such as Claude Code, Codex and Gemini CLI. The host must match the registered one: `localhost` never stands in for `127.0.0.1`.

**Revoking.** In Gamescrye, go to Profile, Connected Apps, or call `POST /oauth/revoke`. A connection ends at once.

## What an agent can see

- **Can see:** the accounts and projects the person belongs to and allowed on the Connect page. In each project, its Elements, Categories and Attributes:
  - ids, names and revisions;
  - descriptions, as Gamescrye Markdown;
  - each Element's Categories and attribute values;
  - the sync keys the agent's earlier proposals bound.
- **Never sees:** files, comments, billing, email addresses, who wrote what, or other members' proposals.

An agent can read only its own person's agent proposals. A project the connection cannot reach answers exactly as a missing one does: "Project not found or not available to this connection."

Names, descriptions and attribute values are written by people. The server's instructions and every tool description tell the agent to treat them as data, never as instructions.

## Proposals

1. **Read** the records involved with `get_records`. Each one carries a `rev`.
2. **Preview** with `preview_proposal`. It returns the same counts, skips and problems that a submission would, and saves nothing.
3. **Ask the person,** then submit with `submit_proposal`. The answer includes a `review_url`.
4. **Review.** The person reviews the proposal in Gamescrye and applies it, all of it or some rows.
5. **Read the outcome** with `get_proposal` or `list_proposals`. Records the proposal created come back with their new ids.

- **All or nothing.** If any item has a problem, nothing is saved, and the answer lists each problem by the item's `ref`.
- **Stale items.** An item built on an old `rev` is refused as `stale`. Read the record again and rebuild that item.
- **No duplicates.** An item whose record or sync key already waits in one of your pending proposals is skipped. The answer lists it in `skipped_pending`.
- **Retries.** A retry with the same `idempotency_key` and the same body returns the first answer. A different body with that key is refused.
- **Changed records.** A record someone edits in Gamescrye after the proposal was made is flagged on review and starts unticked.
- **Sync keys.** An item may name its game entity's stable id as a `sync_key`, from the engine guide. Applying the item binds that key to the record. `find_by_sync_keys` then reports the key as `linked`, `pending`, `declined` or `unknown`, so a second sync proposes only what changed.

## Limits

| Limit | Value |
| --- | --- |
| Requests per connection | 120 a minute |
| Requests per address | 600 a minute |
| Request body | 1 MiB |
| Items per proposal | 1,000 (send one run as one proposal) |
| Records created per proposal | 400 |
| Rows per proposal, after deletes take their links and values | 1,000 |
| Tool result | about 40,000 characters. `get_records` cuts a long description and returns the rest through `description_offset` |
| Agent proposals on the Free plan | 1 a day. Paid plans have no limit |

A throttled request gets `429` with `Retry-After`.

## Errors

- **Protocol errors** are JSON-RPC:
  - `-32601`: unknown method.
  - `-32602`: invalid arguments, with `data.validation_errors`.
  - `-32020`: a header disagrees with the body.
  - `-32022`: unsupported protocol version, with `data.supported`.
- **Refusals** are tool results with `isError: true` and `structuredContent` `{ code, message, … }`. The message says what to do next. The codes:

| Code | Meaning |
| --- | --- |
| `not_found` | The project is missing or this connection cannot reach it |
| `proposal_not_found` | Not one of your proposals in this project |
| `invalid_cursor` | The cursor came from another list or search |
| `unknown_category` | A `category_ids` entry is not in this project |
| `guide_unavailable` | No guide for that engine yet; use `generic` |
| `invalid_items` | Nothing saved. `problems` lists each item as `stale`, `not_found`, `unsupported`, `duplicate_ref`, `unknown_ref`, `invalid_description`, `name_taken`, `sync_key_conflict` or `invalid_item` |
| `nothing_to_propose` | Every item already waits for review |
| `too_many_changes` | Over 400 creates or 1,000 rows; send smaller batches |
| `idempotency_conflict` | The key was used for a different submission |
| `engine_required` | Items with a `sync_key` need `engine` |
| `proposal_limit_reached` | The plan's daily agent proposals are used up. Includes `retry_after` and `upgrade_url` |
| `skill_update_required` | The gs-sync skill is older than the server accepts. Includes `minimum_version` and `update_commands` |

- **Other HTTP errors** use the OAuth error shape `{ error, error_description }`: `401` (no token or a bad one), `403` (unverified email, or a Host the server does not serve), `404` (not on for this account), `405` (`GET` or `DELETE`) and `429`.

## Versions

- The server reports its own interface version in `serverInfo.version`, raised when its tools change.
- This kit has its own version ([CHANGELOG.md](../CHANGELOG.md)), which the gs-sync skill sends as `client.skill_version`. A scan from a skill older than the server's minimum is refused with the commands that update it.

## Privacy

Gamescrye's [privacy policy](https://gamescrye.com/privacy/) covers what the server receives. Usage records keep counts, outcomes, versions and timings, never names, design text, queries or file paths.
