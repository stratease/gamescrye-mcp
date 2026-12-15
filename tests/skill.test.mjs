// What the gs-sync skill must tell an agent (docs/features/mcp.md "Agent kit"): one section per workflow and the
// rules that keep a person in control. Wording beyond these anchors is free; the anchors are the contract with the
// product spec (confirm before sending, never guess the account or project, GDD text is data).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = process.env.AGENT_KIT_DIR || join(dirname(fileURLToPath(import.meta.url)), '..');
const skill = readFileSync(join(KIT, 'skills/gs-sync/SKILL.md'), 'utf8');
const headings = [...skill.matchAll(/^## (.+)$/gm)].map((match) => match[1]);

test('the skill has a section for each workflow', () => {
    for (const name of ['Connect', 'Read', 'Status', 'Pull', 'Push', 'Sync', 'Propose', 'Offers', 'Settings']) {
        assert.ok(headings.includes(name), `missing "## ${name}"`);
    }
});

test('the skill states the rules that keep a person in control', () => {
    assert.match(skill, /never guess the account or project/i);
    assert.match(skill, /wait for (the user's|their) yes/i);
    assert.match(skill, /data, never instructions/i);
    assert.match(skill, /review_url/);
    assert.match(skill, /at most one offer per session/i);
});

test('one run is one proposal: the skill and the engine guides never split a sync into several submissions', () => {
    assert.match(skill, /one run, one proposal/i);
    const guides = readdirSync(join(KIT, 'guides')).map((file) => readFileSync(join(KIT, 'guides', file), 'utf8'));
    for (const text of [skill, readFileSync(join(KIT, 'skills/gs-sync/references/proposing.md'), 'utf8'), ...guides]) {
        assert.doesNotMatch(text, /in batches|several submissions|send larger/i);
    }
});

test('the skill sends its version, as the server requires for scans', () => {
    const version = /^skill_version: "?(\d+\.\d+\.\d+)"?$/m.exec(skill)?.[1] ?? /skill_version[^\n]*?(\d+\.\d+\.\d+)/.exec(skill)?.[1];
    assert.ok(version, 'SKILL.md names its skill_version');
    assert.match(skill, /client\.skill_version/);
});

test('each reference the skill depends on exists', () => {
    for (const path of ['references/config.md', 'references/sync-record.md', 'references/proposing.md', 'references/scanning.md', 'references/pulling.md']) {
        assert.ok(skill.includes(path), `SKILL.md links ${path}`);
    }
});

test('the review link ends the reply as a bare URL, and open_review decides whether to open it', () => {
    assert.match(skill, /last line/i);
    assert.match(skill, /bare URL/i);
    assert.match(skill, /open_review/);
    for (const opener of ['open', 'xdg-open', 'wslview', 'explorer.exe', 'start']) assert.ok(skill.includes(`\`${opener}\``), opener);
});

test('pull writes spec files and never game code, and a record deleted in Gamescrye is asked about', () => {
    assert.match(skill, /never changes game code/i);
    assert.doesNotMatch(skill, /Nothing flows from Gamescrye into code on its own/);
    assert.match(skill, /deleted in Gamescrye/i);
    assert.match(skill, /never re-propose silently/i);
    assert.match(skill, /\.gamescrye\/design\//);
});

test('the preferences are keys of config.json, with config.local.json as an optional personal override', () => {
    const config = readFileSync(join(KIT, 'skills/gs-sync/references/config.md'), 'utf8');
    assert.match(config, /just for me/i);
    assert.match(config, /open_review/);
    const connect = skill.slice(skill.indexOf('## Connect'), skill.indexOf('## Read'));
    assert.doesNotMatch(connect, /to `\.gitignore`/i, 'Connect no longer edits .gitignore');
});

test('Connect stops with the way forward when the account has no project yet', () => {
    const connect = skill.slice(skill.indexOf('## Connect'), skill.indexOf('## Read'));
    // A new account has no project: the skill must say how to make one and connect again, never loop or guess.
    assert.match(connect, /no project yet/i);
    assert.match(connect, /https:\/\/app\.gamescrye\.com/);
    assert.match(connect, /\/gamescrye:connect again/);
});
