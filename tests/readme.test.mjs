// The kit README is what the connector directory and a new user read first (docs/ops/mcp-directory.md): what the
// kit does, how to install it in each kind of client, at least three example prompts, troubleshooting, and where the
// privacy policy and support are. Run: node --test agent-kit/tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = process.env.AGENT_KIT_DIR || join(dirname(fileURLToPath(import.meta.url)), '..');
const readme = readFileSync(join(KIT, 'README.md'), 'utf8');

/** The body of one `## Heading` section, or null when the README has no such heading. */
function section(title) {
    const start = readme.indexOf(`\n## ${title}\n`);
    if (start === -1) return null;
    const rest = readme.slice(start + title.length + 5);
    const next = rest.indexOf('\n## ');
    return next === -1 ? rest : rest.slice(0, next);
}

test('the README has the sections the directory asks for', () => {
    for (const title of ['What It Does', 'Install', 'Example Prompts', 'Troubleshooting', 'Privacy', 'Support']) {
        assert.notEqual(section(title), null, `missing "## ${title}"`);
    }
});

test('install covers Claude Code, claude.ai, Codex, Gemini CLI, Antigravity CLI and other agents', () => {
    const install = section('Install') ?? '';
    for (const client of ['Claude Code', 'claude.ai', 'Codex', 'Gemini CLI', 'Antigravity CLI', 'Other agents']) {
        assert.match(install, new RegExp(`\\*\\*${client}\\*\\*`), `no setup for ${client}`);
    }
    assert.match(install, /https:\/\/app\.gamescrye\.com\/mcp/);
    // Each agent's own command, as Game Sync hands out (app/Mcp/KitCommands.php in Gamescrye).
    assert.match(install, /codex mcp add gamescrye --url https:\/\/app\.gamescrye\.com\/mcp/);
    assert.match(install, /npx skills add stratease\/gamescrye-mcp -g -a codex/);
    assert.match(install, /gemini extensions install https:\/\/github\.com\/stratease\/gamescrye-mcp/);
    assert.match(install, /agy plugin install https:\/\/github\.com\/stratease\/gamescrye-mcp/);
});

test('there are at least three example prompts', () => {
    const prompts = (section('Example Prompts') ?? '').split('\n').filter((line) => /^- ".+"$/.test(line.trim()));
    assert.ok(prompts.length >= 3, `found ${prompts.length} quoted example prompts`);
});

test('privacy and support link somewhere a person can act on', () => {
    assert.match(section('Privacy') ?? '', /\]\(https:\/\/gamescrye\.com\/privacy\/\)/);
    assert.match(section('Support') ?? '', /\]\(https:\/\//);
});
