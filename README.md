# Gamescrye MCP

The public home of [Gamescrye](https://app.gamescrye.com)'s MCP server for agents. The server is at `https://app.gamescrye.com/mcp`. This repository holds its agent kit: the `gamescrye` Claude Code plugin (with its own marketplace), the `gs-sync` skill, the connect, settings, status, pull, push and sync commands, and the engine guides that let a coding agent read a Gamescrye game design document (GDD) and propose changes to it from a game project. The server itself is part of Gamescrye and is not in this repository.

- [docs/server.md](docs/server.md): connecting, sign-in, protocol versions, limits and errors.
- [docs/tools.md](docs/tools.md): every tool with its inputs and outputs.
- [CHANGELOG.md](CHANGELOG.md): what changed in each release.

## What It Does

- **Reads your GDD.** The agent can list your projects, search Elements, Categories and Attributes, and read them, so it answers design questions with what your team wrote.
- **Proposes, never writes.** Everything the agent suggests arrives in Gamescrye as Pending Changes. Nothing in your GDD changes until you review it and choose Apply.
- **Syncs a game folder, both ways.** In a Unity, Godot, Unreal, GameMaker or Construct 3 project, `/gamescrye:push` finds the design data (enemies, items, levels), compares it with your GDD and proposes what is new or changed. `/gamescrye:pull` brings Gamescrye's changes back as Markdown spec files in `.gamescrye/design/`, including Elements designed but not built yet; it never changes your game code. `/gamescrye:status` shows where the two differ and writes nothing, and `/gamescrye:sync` does status, pull and push in one go, asking once for the summary and once for each record changed on both sides. A sync record in `.gamescrye/sync.json` remembers which file maps to which record, so the next run handles only the difference.
- **Commands take a request.** Type what you want after the command (`/gamescrye:sync only the enemies`). Settings live in `.gamescrye/config.json`, shared by your team; a personal override goes in `.gamescrye/config.local.json`.
- **A clickable review link.** After a proposal, the agent ends its reply with the review link on its own line, and can open it for you (the `open_review` setting).

## Install

**Claude Code**

```bash
claude plugin marketplace add stratease/gamescrye-mcp
claude plugin install gamescrye@gamescrye
```

Run `/mcp` in a session and sign in to Gamescrye when the browser opens. Then `/gamescrye:connect` links the current folder to one of your projects.

**claude.ai** (and Claude Desktop): Settings, Connectors, Add Custom Connector, with the URL `https://app.gamescrye.com/mcp`. Sign in to Gamescrye when asked, and choose the accounts the connection may reach.

**Codex**

```bash
codex mcp add gamescrye --url https://app.gamescrye.com/mcp
npx skills add stratease/gamescrye-mcp -g -a codex
```

`codex mcp add` opens the browser to sign in to Gamescrye right away; `codex mcp login gamescrye` signs in again later. Then type `$gs-sync` in a session, or just ask ("link this folder to my Gamescrye project"). Codex's plugin marketplace can read this repository but not its server entry, so use these commands instead of `codex plugin`.

**Gemini CLI**

```bash
gemini extensions install https://github.com/stratease/gamescrye-mcp
```

The extension adds the MCP server and the gs-sync skill. Run `/mcp auth gamescrye` in a session to sign in.

**Antigravity CLI**

```bash
agy plugin install https://github.com/stratease/gamescrye-mcp
```

The plugin adds the MCP server and the gs-sync skill; Antigravity asks you to sign in when it first connects. Type `/gs-sync` in a session, or just ask.

**Other agents** (Cursor, Copilot and others that read skills):

```bash
npx skills add stratease/gamescrye-mcp
```

then add the MCP server `https://app.gamescrye.com/mcp` (HTTP) in the agent's settings. An agent that speaks MCP OAuth signs in by itself.

Outside Claude Code, the server's prompts `connect`, `status`, `pull`, `push`, `sync` and `settings` are the same commands, in whatever form the agent shows MCP prompts. Every project's **Game Sync** page in Gamescrye shows these setups with that project already filled in.

## Example Prompts

- "Which enemies in our GDD have no Speed attribute yet?"
- "Sync this Godot project with Gamescrye and show me what you would propose before you send it."
- "/gamescrye:pull only the enemies"
- "Add the three new bosses we just discussed to the GDD as Elements in the Bosses category."

## Troubleshooting

- **"Project not found or not available to this connection."** The connection may reach only some of your accounts. Revoke it under Profile, Connected Apps in Gamescrye, then connect again and tick the account.
- **The agent cannot see the Gamescrye tools.** Sign in again: `/mcp` in Claude Code, the connector in claude.ai, `codex mcp login gamescrye`, or `/mcp auth gamescrye` in Gemini CLI. An expired or revoked connection asks for a new sign-in.
- **Sign-in never finishes.** The agent waits for the browser to come back to a local address on your machine (`http://127.0.0.1:…/callback`), which a browser elsewhere cannot reach: Codex in WSL with a Windows browser, over SSH, or in a container. In Codex, run `codex mcp login gamescrye --no-browser`, open the address it prints in any browser, allow, and paste the address the browser then fails to load back into Codex.
- **`codex mcp logout` cannot delete tokens from the keyring.** Where there is no system keyring (WSL, most containers), add `mcp_oauth_credentials_store = "file"` to `~/.codex/config.toml` and sign in again.
- **"Nothing was saved: this account's plan allows no more agent proposals today."** The Free plan accepts one agent proposal a day. The answer says when to try again, and paid plans have no limit.
- **"This record changed since you read it."** Someone edited the record in Gamescrye after the agent read it. Ask the agent to sync again; it reads the new version first.
- **"This gs-sync skill is older than the server accepts."** Update the kit with the command in the answer for your agent (see [Versions](#versions)).

## Privacy

Gamescrye's [privacy policy](https://gamescrye.com/privacy/) covers what the MCP server receives. The agent reads only your projects' design records (names, descriptions, categories and attribute values); it never reads files, comments, billing details or other members' proposals. Usage events record counts and outcomes, never names, text or file paths.

## Support

Report a problem or ask a question in [this repository's issues](https://github.com/stratease/gamescrye-mcp/issues).

## Versions

Releases follow [semantic versioning](https://semver.org) and are tagged `vX.Y.Z`; [CHANGELOG.md](CHANGELOG.md) lists each one. The version is in `.claude-plugin/plugin.json`, and the gs-sync skill reports the same number to the server.
- **Patch** releases fix wording, a guide's detail or the docs. Agents do the same things.
- **Minor** releases add something, such as a command, a guide or a setting, and keep working with what you have.
- **Major** releases need you to change something, such as a config file format or an older server feature that is gone.

Claude Code installs a new version only when the version number changes. To update:

| Agent | Command |
| --- | --- |
| Claude Code | `claude plugin marketplace update gamescrye && claude plugin update gamescrye@gamescrye` |
| Codex | `npx skills add stratease/gamescrye-mcp -g -a codex` |
| Gemini CLI | `gemini extensions update gamescrye` |
| Antigravity CLI | `agy plugin install https://github.com/stratease/gamescrye-mcp` |
| Other agents | `npx skills add stratease/gamescrye-mcp` |

When the server needs a newer skill, it refuses a sync and lists these commands.

## Contributing

This repository is published from Gamescrye's own source, so changes made here directly would be overwritten. Issues and pull requests are welcome: a maintainer applies an accepted change upstream, and it comes back in the next release. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE). The Gamescrye name and the GS icon identify the official kit; a fork should use its own name and icon.

## Testing against another server

The plugin's server URL is `${GAMESCRYE_MCP_URL:-https://app.gamescrye.com/mcp}`. To try a local Gamescrye, install from a local copy of this repository (a clone, or `agent-kit/` in Gamescrye's source) and set the variable before starting Claude Code:

```bash
claude plugin marketplace add ./gamescrye-mcp
claude plugin install gamescrye@gamescrye
GAMESCRYE_MCP_URL=http://localhost:8123/mcp claude
```

The other agents' packages always name production, so add the local server and the skill separately:

```bash
# Codex
codex mcp add gamescrye --url http://localhost:8123/mcp
npx skills add ./gamescrye-mcp -g -a codex
# Gemini CLI (then /mcp auth gamescrye)
gemini mcp add --scope user --transport http gamescrye http://localhost:8123/mcp
npx skills add ./gamescrye-mcp -g -a gemini-cli
# Antigravity CLI: add { "mcpServers": { "gamescrye": { "url": "http://localhost:8123/mcp" } } } to ~/.gemini/config/mcp_config.json
npx skills add ./gamescrye-mcp -g -a antigravity-cli
```

Use the server's host exactly as it is configured (`localhost`, not `127.0.0.1`): any other host name is refused.
