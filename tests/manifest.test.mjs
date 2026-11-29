// The kit's packaging rules (docs/features/mcp.md "Agent kit"): the plugin and marketplace manifests, the MCP server
// entry with its URL override, the skill's frontmatter and size, files the skill links to, the commands, and every
// tool the kit names against the server's published contract (contract/tools.json, written by McpToolContractTest).
// Run: node --test agent-kit/tests. AGENT_KIT_DIR checks another copy (the publish script's output).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = process.env.AGENT_KIT_DIR || join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(KIT, path), 'utf8');
const json = (path) => JSON.parse(read(path));

/** Every file under a kit folder, as kit-relative paths. */
export function files(dir = '') {
    const root = join(KIT, dir);
    if (!existsSync(root)) return [];
    return readdirSync(root).flatMap((name) => {
        const path = join(root, name);
        return statSync(path).isDirectory() ? files(relative(KIT, path)) : [relative(KIT, path)];
    });
}

/** YAML-ish frontmatter of a Markdown file: `key: value` lines between the first two `---`. */
export function frontmatter(text) {
    const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
    if (!match) return null;
    return Object.fromEntries(match[1].split('\n').filter((line) => /^[a-z_-]+:/.test(line))
        .map((line) => [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 1).trim()]));
}

/** Compare two `X.Y.Z` versions: negative, zero or positive, as sort comparators do. */
export function compareVersions(a, b) {
    const [x, y] = [a, b].map((version) => version.split('.').map(Number));
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}

test('the plugin manifest names the plugin and its public repository', () => {
    const plugin = json('.claude-plugin/plugin.json');
    assert.equal(plugin.name, 'gamescrye');
    assert.doesNotMatch(plugin.name, /^(claude|anthropic)-/);
    assert.ok(plugin.description?.length > 0);
    assert.match(plugin.repository, /^https:\/\/github\.com\/[^/]+\/[^/]+$/);
});

// Releases are tagged v{version} (bin/publish-agent-kit). Claude Code installs an update only when this number changes,
// and the skill sends it to the server as client.skill_version, so every place that states it must agree.
test('the kit has one semantic version that the changelog, the skill and its examples agree on', () => {
    const { version } = json('.claude-plugin/plugin.json');
    assert.match(version ?? '', /^\d+\.\d+\.\d+$/, 'plugin.json has a semantic version');
    const latest = /^## (\S+) - \d{4}-\d{2}-\d{2}$/m.exec(read('CHANGELOG.md'))?.[1];
    assert.equal(latest, version, 'the top CHANGELOG.md entry is this version');
    const skill = read('skills/gs-sync/SKILL.md');
    assert.match(skill, new RegExp(`This is skill version ${version.replace(/\./g, '\\.')}\\.`), 'SKILL.md states this version');
    for (const path of files().filter((file) => file.endsWith('.md'))) {
        for (const [, stated] of read(path).matchAll(/(?<!minimum_)skill_version["`]?:? ?"(\d+\.\d+\.\d+)"/g)) {
            assert.equal(stated, version, `${path} gives skill_version ${stated}`);
        }
    }
});

test('no guide asks for a newer skill than this kit', () => {
    const { version } = json('.claude-plugin/plugin.json');
    for (const path of files('guides')) {
        const minimum = frontmatter(read(path))?.minimum_skill_version?.replace(/"/g, '');
        assert.ok(minimum && compareVersions(minimum, version) <= 0, `${path} needs skill ${minimum}, the kit is ${version}`);
    }
});

test('the kit is MIT licensed and has a square PNG icon the plugin directory accepts', () => {
    const plugin = json('.claude-plugin/plugin.json');
    assert.equal(plugin.license, 'MIT');
    assert.match(read('LICENSE'), /^MIT License\n/);
    const icon = readFileSync(join(KIT, plugin.icon));
    assert.equal(icon.subarray(1, 4).toString('ascii'), 'PNG', `${plugin.icon} is a PNG`);
    const [width, height] = [icon.readUInt32BE(16), icon.readUInt32BE(20)];
    assert.equal(width, height, 'the icon is square');
    assert.ok(width >= 512 && width <= 2048, `the icon is ${width} px; the directory takes 512 to 2048`);
    assert.ok(icon.length < 2 * 1024 * 1024, 'the icon is under 2 MB');
});

test('the repository is its own marketplace', () => {
    const marketplace = json('.claude-plugin/marketplace.json');
    assert.equal(marketplace.name, 'gamescrye');
    assert.deepEqual(marketplace.plugins.map((plugin) => [plugin.name, plugin.source]), [['gamescrye', './']]);
});

test('the MCP server defaults to production and GAMESCRYE_MCP_URL overrides it', () => {
    const server = json('.mcp.json').mcpServers.gamescrye;
    assert.equal(server.type, 'http');
    assert.equal(server.url, '${GAMESCRYE_MCP_URL:-https://app.gamescrye.com/mcp}');
});

// The same repository installs in Gemini CLI (gemini-extension.json) and Antigravity CLI (.antigravity-plugin/ with
// mcp_config.json). Both read skills/ as is; neither can expand the Claude URL override, so they name production and a
// local server is added by hand (docs/features/mcp.md "Testing with a local agent").
test('the Gemini extension and Antigravity plugin carry the kit\'s version and name the production MCP server', () => {
    const { name, version, description } = json('.claude-plugin/plugin.json');
    const gemini = json('gemini-extension.json');
    assert.deepEqual([gemini.name, gemini.version, gemini.description], [name, version, description]);
    // `url` with `type: "http"`: Gemini CLI 0.71 warns that `httpUrl` is deprecated.
    assert.deepEqual(gemini.mcpServers, { gamescrye: { type: 'http', url: 'https://app.gamescrye.com/mcp' } });

    const antigravity = json('.antigravity-plugin/plugin.json');
    assert.deepEqual([antigravity.name, antigravity.version, antigravity.description], [name, version, description]);
    assert.match(antigravity.name, /^[a-z0-9]+(-[a-z0-9]+)*$/, 'Antigravity names are kebab-case');
    const allowed = ['$schema', 'name', 'displayName', 'version', 'description', 'disabled', 'logo', 'suggestedPrompts', 'skills',
        'author', 'homepage', 'repository', 'license', 'keywords', 'extensions'];
    assert.deepEqual(Object.keys(antigravity).filter((key) => !allowed.includes(key)), [], 'the Antigravity schema refuses other fields');
    assert.ok((antigravity.suggestedPrompts ?? []).length <= 3);
    assert.deepEqual(json('mcp_config.json').mcpServers, { gamescrye: { url: 'https://app.gamescrye.com/mcp' } });
});

test('nothing sits in a top-level bin/, which claude.ai refuses', () => {
    assert.equal(existsSync(join(KIT, 'bin')), false);
});

test('each skill has valid frontmatter, stays under 500 lines and links only to files that exist', () => {
    const skills = readdirSync(join(KIT, 'skills'));
    assert.ok(skills.includes('gs-sync'));
    for (const skill of skills) {
        const text = read(`skills/${skill}/SKILL.md`);
        const meta = frontmatter(text);
        assert.equal(meta?.name, skill);
        assert.ok(meta.description.length >= 1 && meta.description.length <= 1024, `${skill} description length`);
        assert.ok(text.split('\n').length < 500, `${skill} SKILL.md is under 500 lines`);
        const linked = [...text.matchAll(/\]\(((?:references|assets)\/[^)#\s]+)\)|`((?:references|assets)\/[^`\s]+)`/g)].map((m) => m[1] ?? m[2]);
        for (const path of linked) assert.ok(existsSync(join(KIT, 'skills', skill, path)), `${skill} links ${path}`);
    }
});

test('the skill leaves the slash menu: the commands are how people invoke it', () => {
    assert.equal(frontmatter(read('skills/gs-sync/SKILL.md'))['user-invocable'], 'false');
});

test('the six commands exist with a description, an argument hint and a body that takes the request', () => {
    assert.deepEqual(readdirSync(join(KIT, 'commands')).sort(), ['connect.md', 'pull.md', 'push.md', 'settings.md', 'status.md', 'sync.md']);
    for (const name of ['connect', 'settings', 'status', 'pull', 'push', 'sync']) {
        const text = read(`commands/${name}.md`);
        const meta = frontmatter(text);
        assert.ok(meta?.description, `${name} description`);
        assert.match(meta['argument-hint'] ?? '', /^'\[.*\]'$/, `${name} argument-hint`);
        const body = text.replace(/^---\n[\s\S]*?\n---\n/, '');
        assert.ok(body.trim().length > 0, `${name} body`);
        assert.equal(body.split('$ARGUMENTS').length - 1, 1, `${name} places $ARGUMENTS once`);
    }
});

test('every tool the kit names is one the server publishes', () => {
    const published = new Set(json('contract/tools.json').tools.map((tool) => tool.name));
    assert.ok(published.size > 0);
    const kitText = files().filter((path) => path.endsWith('.md')).map((path) => [path, read(path)]);
    for (const [path, text] of kitText) {
        for (const [, name] of text.matchAll(/`((?:list|get|search|find|submit|preview)_[a-z_]+)`/g)) {
            assert.ok(published.has(name), `${path} names ${name}, which the server does not publish`);
        }
    }
});
