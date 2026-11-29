// bin/publish-agent-kit mirrors agent-kit/ into a checkout of the public repository, commits and tags v{version} there,
// and never pushes (docs/features/mcp.md "Releasing the kit"). Each test runs the real script against throwaway git
// repositories: a source repository holding a copy of this kit (AGENT_KIT_SOURCE_REPO) and a public checkout.
// Run: node --test agent-kit/tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(KIT, '..', 'bin', 'publish-agent-kit');
// Outside the Gamescrye repository (no artisan beside the kit) there is no script to test; while the script runs the
// kit's tests it sets AGENT_KIT_PUBLISHING, so these tests do not start it again.
const skip = !existsSync(join(KIT, '..', 'artisan')) || process.env.AGENT_KIT_PUBLISHING === '1';
const identity = { GIT_AUTHOR_NAME: 'Kit Test', GIT_AUTHOR_EMAIL: 'kit@example.com', GIT_COMMITTER_NAME: 'Kit Test', GIT_COMMITTER_EMAIL: 'kit@example.com' };

/** Run git in a folder. */
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, ...identity } }).trim();

/** A source repository with this kit committed under agent-kit/, and an empty public checkout with one commit. */
function repositories() {
    const root = mkdtempSync(join(tmpdir(), 'kit-publish-'));
    const source = join(root, 'source');
    const target = join(root, 'public');
    cpSync(KIT, join(source, 'agent-kit'), { recursive: true });
    git(root, 'init', '-q', source);
    git(source, 'add', '-A');
    git(source, 'commit', '-q', '-m', 'source');
    git(root, 'init', '-q', target);
    writeFileSync(join(target, 'stale.md'), 'removed upstream\n');
    git(target, 'add', '-A');
    git(target, 'commit', '-q', '-m', 'initial');
    return { root, source, target };
}

/**
 * Release a new kit version in the source repository: the plugin version, the skill's statements of it and a changelog
 * entry, as a person releasing does, plus one changed line in the README, committed.
 */
function release(source, version) {
    const kit = join(source, 'agent-kit');
    const plugin = join(kit, '.claude-plugin/plugin.json');
    const old = JSON.parse(readFileSync(plugin, 'utf8')).version;
    for (const path of [plugin, join(kit, 'gemini-extension.json'), join(kit, '.antigravity-plugin/plugin.json'),
        join(kit, 'skills/gs-sync/SKILL.md'), join(kit, 'skills/gs-sync/references/proposing.md')]) {
        writeFileSync(path, readFileSync(path, 'utf8').replaceAll(`version ${old}`, `version ${version}`)
            .replaceAll(`"version": "${old}"`, `"version": "${version}"`).replaceAll(`skill_version: "${old}"`, `skill_version: "${version}"`)
            .replaceAll(`"skill_version": "${old}"`, `"skill_version": "${version}"`));
    }
    const changelog = join(kit, 'CHANGELOG.md');
    writeFileSync(changelog, readFileSync(changelog, 'utf8').replace('\n## ', `\n## ${version} - 2026-12-01\n\nA test release.\n\n## `));
    git(source, 'commit', '-q', '-am', `kit ${version}`);
}

/** Change the README without a new version, committed. */
function editReadme(source) {
    const readme = join(source, 'agent-kit/README.md');
    writeFileSync(readme, `${readFileSync(readme, 'utf8')}\nOne more line.\n`);
    git(source, 'commit', '-q', '-am', 'readme');
}

/** Run the publish script for a source repository. */
function publish(source, target) {
    return spawnSync(SCRIPT, [target], { encoding: 'utf8', env: { ...process.env, ...identity, AGENT_KIT_SOURCE_REPO: source } });
}

test('the public checkout matches the kit, with the source commit named', { skip }, () => {
    const { root, source, target } = repositories();
    try {
        const run = publish(source, target);
        assert.equal(run.status, 0, run.stderr + run.stdout);
        assert.equal(readFileSync(join(target, 'skills/gs-sync/SKILL.md'), 'utf8'), readFileSync(join(KIT, 'skills/gs-sync/SKILL.md'), 'utf8'));
        assert.ok(existsSync(join(target, '.claude-plugin/plugin.json')));
        assert.ok(!existsSync(join(target, 'stale.md')), 'a file the kit no longer has is removed');
        assert.equal(git(target, 'status', '--porcelain'), '', 'everything is committed');
        assert.match(git(target, 'log', '-1', '--format=%B'), new RegExp(git(source, 'rev-parse', 'HEAD')));
        assert.match(run.stdout, /git -C .+ push --follow-tags/, 'it prints the push command, tags included');
        const { version } = JSON.parse(readFileSync(join(KIT, '.claude-plugin/plugin.json'), 'utf8'));
        assert.equal(git(target, 'rev-list', '-n', '1', `v${version}`), git(target, 'rev-parse', 'HEAD'), 'the release is tagged');
        assert.equal(git(target, 'branch', '-r'), '', 'it never pushes');
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test('a second run with nothing new makes no commit', { skip }, () => {
    const { root, source, target } = repositories();
    try {
        assert.equal(publish(source, target).status, 0);
        const head = git(target, 'rev-parse', 'HEAD');
        const again = publish(source, target);
        assert.equal(again.status, 0, again.stderr);
        assert.equal(git(target, 'rev-parse', 'HEAD'), head);
        assert.match(again.stdout, /Nothing to publish/);
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test('uncommitted kit changes stop it before anything is copied', { skip }, () => {
    const { root, source, target } = repositories();
    try {
        writeFileSync(join(source, 'agent-kit/README.md'), 'draft\n');
        const run = publish(source, target);
        assert.notEqual(run.status, 0);
        assert.match(run.stderr, /agent-kit has uncommitted changes/);
        assert.ok(existsSync(join(target, 'stale.md')), 'the public checkout is untouched');
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test('a kit that fails its own tests is not published', { skip }, () => {
    const { root, source, target } = repositories();
    try {
        writeFileSync(join(source, 'agent-kit/README.md'), '# Gamescrye Agent Kit\n');
        git(source, 'commit', '-q', '-am', 'break the README');
        const run = publish(source, target);
        assert.notEqual(run.status, 0);
        assert.match(run.stderr, /kit tests failed/);
        assert.ok(existsSync(join(target, 'stale.md')), 'the public checkout is untouched');
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test('a kit change without a new version is refused and leaves the checkout as it was', { skip }, () => {
    const { root, source, target } = repositories();
    try {
        assert.equal(publish(source, target).status, 0);
        const head = git(target, 'rev-parse', 'HEAD');
        editReadme(source);
        const run = publish(source, target);
        assert.notEqual(run.status, 0);
        assert.match(run.stderr, /raise the version/);
        assert.equal(git(target, 'rev-parse', 'HEAD'), head);
        assert.equal(git(target, 'status', '--porcelain'), '', 'the copy was undone');
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test('a new version is committed and tagged beside the old one', { skip }, () => {
    const { root, source, target } = repositories();
    try {
        assert.equal(publish(source, target).status, 0);
        editReadme(source);
        release(source, '7.1.0');
        const run = publish(source, target);
        assert.equal(run.status, 0, run.stderr + run.stdout);
        assert.equal(git(target, 'rev-list', '-n', '1', 'v7.1.0'), git(target, 'rev-parse', 'HEAD'));
        assert.equal(git(target, 'tag', '--list', 'v*').split('\n').length, 2, 'the first release keeps its tag');
        assert.match(readFileSync(join(target, 'README.md'), 'utf8'), /One more line/);
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test('a version older than the latest release is refused', { skip }, () => {
    const { root, source, target } = repositories();
    try {
        release(source, '7.2.0');
        assert.equal(publish(source, target).status, 0);
        release(source, '7.1.5');
        const run = publish(source, target);
        assert.notEqual(run.status, 0);
        assert.match(run.stderr, /older than the latest release v7\.2\.0/);
        assert.equal(git(target, 'tag', '--list', 'v*'), 'v7.2.0');
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});
