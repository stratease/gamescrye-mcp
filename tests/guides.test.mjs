// The engine guides' rules (docs/features/mcp.md "Agent kit"): frontmatter the server can parse, the six sections in
// order, the size cap, and every guide's globs and id rule checked against a tiny fixture project in the engine's real
// on-disk format (fixtures/<engine>/ with an expected.json). Run: node --test agent-kit/tests.
// AGENT_KIT_DIR checks another copy (the publish script's output).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = process.env.AGENT_KIT_DIR || join(dirname(fileURLToPath(import.meta.url)), '..');
const ENGINES = ['unity', 'godot', 'unreal', 'gamemaker', 'construct3'];
const KEYS = ['engine', 'version', 'minimum_skill_version', 'detect', 'data_globs', 'ignore_globs', 'id_source'];
const SECTIONS = ['Detect', 'Where Design Data Lives', 'What to Ignore', 'Stable IDs', 'Extracting Records', 'Limits'];
// Files each fixture holds only to prove an ignored folder or file is skipped.
const NOISE = {
    unity: ['Library/ScriptAssemblies/Assembly-CSharp.dll', 'Temp/UnityLockfile'],
    godot: ['.godot/imported/harbor.png-1a2b3c.ctex', '.godot/uid_cache.bin'],
    unreal: ['Intermediate/Build/Win64/Goblins.obj', 'Saved/Logs/Goblins.log'],
    gamemaker: ['options/windows/options_windows.yy', 'Goblins.resource_order'],
    construct3: ['export/index.html', 'project.c3proj.bak'],
};

const read = (path) => readFileSync(join(KIT, path), 'utf8');

/** Every file under a folder, as `/`-separated paths relative to it. */
function walk(root, dir = '') {
    return readdirSync(join(root, dir)).flatMap((name) => {
        const rel = dir ? `${dir}/${name}` : name;
        return statSync(join(root, rel)).isDirectory() ? walk(root, rel) : [rel];
    });
}

/** Mirror of App\Mcp\EngineGuides::frontmatter: `key: value`, JSON-decoding values that start with `[`, `{` or `"`. */
export function parseFrontmatter(text) {
    const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
    if (!match) return null;
    const meta = {};
    for (const line of match[1].split(/\r?\n/)) {
        const pair = /^([a-z_][a-z0-9_]*):\s*(.*)$/.exec(line);
        if (!pair) continue;
        const value = pair[2].trim();
        meta[pair[1]] = value !== '' && '[{"'.includes(value[0]) ? JSON.parse(value) : value;
    }
    return meta;
}

/** A glob over `/`-separated relative paths: `**` crosses folders (`**` + `/` may match none), `*` and `?` stay in one. */
export function globToRegExp(glob) {
    let out = '';
    for (let i = 0; i < glob.length; i++) {
        const c = glob[i];
        if (c === '*' && glob[i + 1] === '*') {
            if (glob[i + 2] === '/') { out += '(?:.*/)?'; i += 2; } else { out += '.*'; i += 1; }
        } else if (c === '*') out += '[^/]*';
        else if (c === '?') out += '[^/]';
        else out += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    }
    return new RegExp(`^${out}$`);
}
const matches = (globs, path) => globs.some((glob) => globToRegExp(glob).test(path));

test('the glob helper handles **, * and ?', () => {
    assert.ok(globToRegExp('Assets/**/*.meta').test('Assets/a.meta'));
    assert.ok(globToRegExp('Assets/**/*.meta').test('Assets/x/y/a.meta'));
    assert.ok(!globToRegExp('*.uproject').test('sub/a.uproject'));
    assert.ok(globToRegExp('Library/**').test('Library/a/b.bin'));
    assert.ok(globToRegExp('**/*.import').test('a.import'));
    assert.ok(globToRegExp('a?.txt').test('ab.txt') && !globToRegExp('a?.txt').test('a/.txt'));
});

const fixtureDir = (engine) => join(KIT, 'fixtures', engine);
const fixtureFiles = (engine) => walk(fixtureDir(engine)).filter((file) => file !== 'expected.json');
const readFixture = (engine, file) => readFileSync(join(fixtureDir(engine), file), 'utf8');

/** The `sync_key` an engine's id_source rule gives an Element, computed from the fixture alone. */
const RULES = {
    unity_guid: (engine, source) => /^guid: ([0-9a-f]{32})\s*$/m.exec(readFixture(engine, `${source}.meta`))[1],
    godot_uid: (engine, source) => /^\[gd_(?:resource|scene)[^\]]*\buid="(uid:\/\/[^"]+)"/m.exec(readFixture(engine, source))?.[1] ?? `res://${source}`,
    unreal_path: (engine, source, record) => {
        const path = `/Game/${source.replace(/^Content\//, '').replace(/\.[^./]+$/, '')}`;
        const row = record.sync_key.includes(':') ? record.sync_key.split(':')[1] : null;
        if (!row) return path;
        // A DataTable row: the table's first column must hold the row name.
        const rows = readFixture(engine, source).split(/\r?\n/).slice(1).map((line) => line.split(',')[0].replace(/"/g, ''));
        assert.ok(rows.includes(row), `${source} has row ${row}`);
        return `${path}:${row}`;
    },
    gamemaker_name: (engine, source) => {
        const [folder, dir] = source.split('/');
        const name = /"%Name":\s*"([^"]+)"/.exec(readFixture(engine, source))[1];
        assert.equal(name, dir, `${source}: resource name matches its folder`);
        return `${folder}/${name}`;
    },
    construct_name: (engine, source) => {
        const [kind, file] = source.split('/');
        const stem = file.replace(/\.json$/, '');
        assert.equal(JSON.parse(readFixture(engine, source)).name, stem, `${source}: name matches its file`);
        return `${kind}/${stem}`;
    },
};

test('every engine has a guide and a fixture', () => {
    for (const engine of ENGINES) {
        assert.ok(existsSync(join(KIT, 'guides', `${engine}.md`)), `${engine} guide`);
        assert.ok(existsSync(join(fixtureDir(engine), 'expected.json')), `${engine} expected.json`);
    }
});

for (const engine of [...ENGINES, 'generic']) {
    const path = `guides/${engine}.md`;
    if (!existsSync(join(KIT, path))) continue;
    const text = read(path);
    const meta = parseFrontmatter(text);

    test(`${engine}: frontmatter parses with all seven keys`, () => {
        assert.ok(meta, 'frontmatter present');
        for (const key of KEYS) assert.ok(key in meta, `has ${key}`);
        assert.equal(meta.engine, engine);
        assert.match(meta.version, /^\d+\.\d+\.\d+$/);
        assert.match(meta.minimum_skill_version, /^\d+\.\d+\.\d+$/);
        for (const key of ['detect', 'data_globs', 'ignore_globs']) assert.ok(Array.isArray(meta[key]), `${key} is an array`);
        assert.ok(meta.id_source.length > 0);
    });

    test(`${engine}: required sections in order, under 40,000 characters`, () => {
        const headings = [...text.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
        assert.deepEqual(headings.filter((h) => SECTIONS.includes(h)), SECTIONS);
        assert.ok(text.length < 40000, `${text.length} characters`);
    });
}

for (const engine of ENGINES) {
    const guide = join(KIT, 'guides', `${engine}.md`);
    const fixture = join(fixtureDir(engine), 'expected.json');
    if (!existsSync(guide) || !existsSync(fixture)) continue;
    const text = readFileSync(guide, 'utf8');
    const meta = parseFrontmatter(text);
    const expected = JSON.parse(readFileSync(fixture, 'utf8'));
    const own = fixtureFiles(engine);

    test(`${engine}: detect globs match its own fixture and no other engine's`, () => {
        assert.ok(meta.detect.length > 0, 'detect is not empty');
        assert.ok(own.some((file) => matches(meta.detect, file)), 'matches own fixture');
        for (const other of ENGINES.filter((e) => e !== engine)) {
            const hit = fixtureFiles(other).find((file) => matches(meta.detect, file));
            assert.equal(hit, undefined, `matches ${other} fixture file ${hit}`);
        }
    });

    test(`${engine}: sources are design data, noise is ignored`, () => {
        assert.equal(expected.engine, engine);
        assert.ok(expected.records.length > 0);
        for (const { source } of expected.records) {
            assert.ok(own.includes(source), `${source} exists in the fixture`);
            assert.ok(matches(meta.data_globs, source), `${source} matches data_globs`);
            assert.ok(!matches(meta.ignore_globs, source), `${source} matches ignore_globs`);
        }
        for (const file of NOISE[engine]) {
            assert.ok(own.includes(file), `${file} exists in the fixture`);
            assert.ok(matches(meta.ignore_globs, file), `${file} matches ignore_globs`);
        }
    });

    test(`${engine}: every sync_key follows the guide's id rule`, () => {
        assert.ok(RULES[meta.id_source], `known id_source ${meta.id_source}`);
        assert.match(text, /category:/, 'Stable IDs states the category key convention');
        assert.match(text, /attribute:/, 'Stable IDs states the attribute key convention');
        for (const record of expected.records) {
            const key = record.type === 'element'
                ? RULES[meta.id_source](engine, record.source, record)
                : `${record.type}:${record.name}`;
            assert.equal(record.sync_key, key, `${record.type} ${record.name}`);
        }
    });
}
