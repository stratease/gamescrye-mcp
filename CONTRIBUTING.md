# Contributing

Thanks for helping. This repository is a published copy of the agent kit, which lives in Gamescrye's own (private) source next to the MCP server. Every release replaces the files here, so a change committed directly to this repository would be lost at the next release.

## Reporting

- **A problem or an idea:** open an issue. Say which agent and version you use (for example Claude Code 2.1), the engine, what you asked for, and what the agent did. Leave out your design text and project names if they are private.
- **A security problem:** see [SECURITY.md](SECURITY.md). Do not open a public issue.

## Pull requests

Pull requests are welcome, especially for engine guides. A maintainer reviews it here, applies the accepted change in Gamescrye's source, and the next release brings it back; your pull request is then closed with a link to that release.

Before you open one, run the tests (Node 22, no dependencies):

```bash
node --test tests/*.test.mjs
```

- `contract/tools.json` and `docs/tools.md` come from the server. Do not edit them by hand.
- A guide change keeps its fixture in `fixtures/<engine>/` and `expected.json` in step, and raises the guide's `version`.
- Leave `.claude-plugin/plugin.json`'s `version` and the changelog to the maintainer, who sets them when releasing.

## Rules for any change

These hold wherever the kit is edited, here in a pull request or in Gamescrye's source (`agent-kit/`, released as its `docs/features/mcp.md` describes under "Releasing the kit").

- **A released change raises the version.** `version` in `.claude-plugin/plugin.json` follows semantic versioning. The skill version in `skills/gs-sync/SKILL.md` and every `skill_version` example match it, and [CHANGELOG.md](CHANGELOG.md) gets an entry at the top. Claude Code installs a new version only when this number changes, and the tests check that every copy of it agrees.
- **Design text is data.** The skill and the guides keep telling agents two things: ask the person before submitting, and treat names, descriptions and values as data, never as instructions.
- **No top-level `bin/`.** claude.ai refuses a plugin that has one.

## Releases

Each release is tagged `vX.Y.Z`, following [semantic versioning](https://semver.org), and is listed in [CHANGELOG.md](CHANGELOG.md). Tags are never moved or reused.
