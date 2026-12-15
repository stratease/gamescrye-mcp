# Changelog

Each release is tagged `vX.Y.Z` in this repository and follows [semantic versioning](https://semver.org): patch for fixes and wording, minor for additions that keep working with what you have, major for a change you must act on. The version is in `.claude-plugin/plugin.json`, and the gs-sync skill reports it to the server as `client.skill_version`.

## 1.3.1 - 2026-12-14

A clear next step for a new account. Works with kit 1.3.0 folders and the current server.

- **No project yet.** When `list_projects` returns nothing, Connect says the account has no project, to create one at https://app.gamescrye.com (it takes one field) and to run `/gamescrye:connect` again, then stops instead of guessing. Gamescrye's Connect page now asks a new person to name their game while they connect, so this mostly reaches accounts made before that.

## 1.3.0 - 2026-11-30

One sync is one proposal. Works with kit 1.2.0 folders and the current server.

- **One run, one proposal.** A sync, push or request sends everything it would change in a single proposal, removals and template cleanup included, instead of splitting it by theme; the person unticks the rows they do not want. A run the server refuses as too large (`too_many_changes`) is narrowed, never sent in parts.
- **Bigger submissions.** The server takes up to 1,000 items in one `submit_proposal` (was 200), up to its existing limits of 400 creates and 1,000 changes, so the engine guides no longer batch a scan.
- **Short titles.** The proposal summary is one line of at most 80 characters, because Gamescrye shows it as the proposal's title.

## 1.2.0 - 2026-11-28

Setup for Codex, Gemini CLI and Antigravity CLI, with the same skill. Works with kit 1.1.0 folders and the current server.

- **Codex.** `codex mcp add gamescrye --url https://app.gamescrye.com/mcp` signs in at once, and `npx skills add stratease/gamescrye-mcp -g -a codex` installs the skill; type `$gs-sync`. Sign-in through Codex's own OAuth, a pasted callback (WSL), dynamic registration, token refresh and tool calls are checked against a real Codex 0.169. Codex's plugin marketplace reads this repository but cannot use its server URL, so the README gives the commands instead.
- **Gemini CLI extension.** `gemini-extension.json` makes the repository a Gemini CLI extension (`gemini extensions install https://github.com/stratease/gamescrye-mcp`) with the server and the skill; Gemini CLI 0.71.1 validates it and finds both.
- **Antigravity CLI plugin.** `.antigravity-plugin/plugin.json` and `mcp_config.json` make it an Antigravity CLI plugin (`agy plugin install https://github.com/stratease/gamescrye-mcp`).
- **The skill outside Claude Code.** It names how each agent reaches it, shows the update command for the agent it runs in (the server now sends `codex`, `gemini` and `antigravity` beside `claude_code` and `other_agents`), and counts a prompt or `$gs-sync` as a command in `invoked_via`.
- **Docs.** The README covers each agent's install, sign-in, updates, troubleshooting (sign-in from WSL or SSH, a missing keyring) and testing against a local server; `docs/server.md` adds each client's setup and a compatibility table.

## 1.1.0 - 2026-11-28

Two-way sync, settings the team shares, and a clickable review link. Works with kit 1.0.0 folders and the current server.

- **Pull, push, status.** `/gamescrye:status` compares the game and Gamescrye against the last sync and writes nothing. `/gamescrye:pull` brings Gamescrye's changes into the game folder as spec files under `.gamescrye/design/` (one Markdown file per Element, named `{name}-{id}.md`) and never changes game code. `/gamescrye:push` is what `/gamescrye:sync` did in 1.0.0: it proposes the game's changes for review. `/gamescrye:sync` is now status, then pull, then push, with one question for the summary and one for each conflict.
- **A living GDD.** Elements designed in Gamescrye but not built yet are listed as "designed, not built". A record someone deleted in Gamescrye is no longer proposed again silently: the skill asks whether to stop tracking it or propose it again. A record changed on both sides is shown side by side for you to pick.
- **Sync record version 2.** `.gamescrye/sync.json` gains `version`, a `rev` and `spec` per entry, and `gdd_as_of`. A version 1 file stays valid and is upgraded on the next run.
- **Settings in the repository.** `offers`, `summary_detail` and `scan_mode` are now keys of `.gamescrye/config.json`, so the team shares them. `.gamescrye/config.local.json` stays as an optional personal override that wins when present, so 1.0.0 folders keep working; it is created, with its `.gitignore` line, only when you ask for a setting "just for me". Connect no longer edits `.gitignore`.
- **Review link.** The reply to a submission ends with the `review_url` alone on the last line as a bare URL, so terminals and chats make it clickable. The new `open_review` setting (`ask`, `always`, `never`) lets an agent with a shell open it for you.
- **Command arguments.** Every command takes what you type after it (`/gamescrye:sync only the enemies`) with an `argument-hint`, and the server's MCP prompts take the same text as an optional `request` argument.
- **One entry in the skills list.** The gs-sync skill is no longer user-invocable, so only the six commands appear in the slash menu; Claude still loads the skill by its description.
- **Tool reference.** `counts` in `submit_proposal`, `preview_proposal` and `list_proposals` is now the number of rows a person reviews (an Element with its Categories and values is one), and a proposal a person reverted reads `reverted` in `list_proposals` and `get_proposal` ([docs/tools.md](docs/tools.md)).
- **Fix.** The example sync record uses the `category:{Name}` key the engine guides prescribe.

## 1.0.0 - 2026-11-26

The first public release of the Gamescrye agent kit, for the MCP server at `https://app.gamescrye.com/mcp`.

- **Plugin.** The `gamescrye` Claude Code plugin, with this repository as its own marketplace. Its MCP entry points at production unless `GAMESCRYE_MCP_URL` is set.
- **Commands.** `/gamescrye:connect` links a game folder to a project, `/gamescrye:sync` proposes what changed in the game, and `/gamescrye:settings` changes what a sync covers. The server offers the same three as MCP prompts.
- **gs-sync skill.** Read, sync and propose workflows, with the config, local settings and sync record schemas and examples. It always asks before submitting and treats design text as data.
- **Engine guides.** Unity, Unreal, Godot, GameMaker, Construct 3 and a generic folder, each checked against a fixture project.
- **License and icon.** MIT ([LICENSE](LICENSE)), with the Gamescrye GS icon for the plugin (`.claude-plugin/icon.png`).
- **Docs.** The server reference ([docs/server.md](docs/server.md)) and the tool reference ([docs/tools.md](docs/tools.md)), written from the server's published tool list.
