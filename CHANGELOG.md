# Changelog

Each release is tagged `vX.Y.Z` in this repository and follows [semantic versioning](https://semver.org): patch for fixes and wording, minor for additions that keep working with what you have, major for a change you must act on. The version is in `.claude-plugin/plugin.json`, and the gs-sync skill reports it to the server as `client.skill_version`.

## 1.0.0 - 2026-11-26

The first public release of the Gamescrye agent kit, for the MCP server at `https://app.gamescrye.com/mcp`.

- **Plugin.** The `gamescrye` Claude Code plugin, with this repository as its own marketplace. Its MCP entry points at production unless `GAMESCRYE_MCP_URL` is set.
- **Commands.** `/gamescrye:connect` links a game folder to a project, `/gamescrye:sync` proposes what changed in the game, and `/gamescrye:settings` changes what a sync covers. The server offers the same three as MCP prompts.
- **gs-sync skill.** Read, sync and propose workflows, with the config, local settings and sync record schemas and examples. It always asks before submitting and treats design text as data.
- **Engine guides.** Unity, Unreal, Godot, GameMaker, Construct 3 and a generic folder, each checked against a fixture project.
- **License and icon.** MIT ([LICENSE](LICENSE)), with the Gamescrye GS icon for the plugin (`.claude-plugin/icon.png`).
- **Docs.** The server reference ([docs/server.md](docs/server.md)) and the tool reference ([docs/tools.md](docs/tools.md)), written from the server's published tool list.
