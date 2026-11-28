// The settings and sync-record schemas the gs-sync skill writes against (skills/gs-sync/assets/schemas), checked with
// a small validator for the subset of JSON Schema 2020-12 they use, so the kit needs no dependency. Every setting in
// the product spec's table has a property with its documented options and a default, an empty config is valid, and
// the shipped examples validate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = process.env.AGENT_KIT_DIR || join(dirname(fileURLToPath(import.meta.url)), '..');
const SKILL = join(KIT, 'skills/gs-sync/assets');
const load = (path) => JSON.parse(readFileSync(join(SKILL, path), 'utf8'));
const KEYWORDS = new Set(['$schema', '$id', 'title', 'description', 'type', 'enum', 'const', 'properties', 'required',
    'additionalProperties', 'items', 'pattern', 'minimum', 'maxLength', 'minLength', 'default', 'propertyNames', 'examples']);

/**
 * Errors for `value` against `schema` (the keywords in KEYWORDS only); an empty list means valid. Throws on a keyword
 * outside the subset, so a schema cannot quietly rely on one this validator ignores.
 */
export function validate(schema, value, path = '$') {
    for (const key of Object.keys(schema)) if (!KEYWORDS.has(key)) throw new Error(`Unsupported keyword ${key} at ${path}`);
    const errors = [];
    const types = [schema.type].flat().filter(Boolean);
    const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);
    if (types.length && !types.some((t) => t === typeOf(value) || (t === 'number' && typeof value === 'number'))) {
        return [`${path}: expected ${types.join('|')}`];
    }
    if (schema.enum && !schema.enum.some((option) => option === value)) errors.push(`${path}: not one of ${schema.enum.join(', ')}`);
    if (schema.const !== undefined && schema.const !== value) errors.push(`${path}: must be ${schema.const}`);
    if (typeof value === 'string') {
        if (schema.pattern && !new RegExp(schema.pattern, 'u').test(value)) errors.push(`${path}: does not match ${schema.pattern}`);
        if (schema.maxLength !== undefined && value.length > schema.maxLength) errors.push(`${path}: longer than ${schema.maxLength}`);
        if (schema.minLength !== undefined && value.length < schema.minLength) errors.push(`${path}: shorter than ${schema.minLength}`);
    }
    if (typeof value === 'number' && schema.minimum !== undefined && value < schema.minimum) errors.push(`${path}: below ${schema.minimum}`);
    if (Array.isArray(value) && schema.items) value.forEach((item, i) => errors.push(...validate(schema.items, item, `${path}[${i}]`)));
    if (typeOf(value) === 'object') {
        for (const key of schema.required ?? []) if (!(key in value)) errors.push(`${path}.${key}: required`);
        for (const [key, item] of Object.entries(value)) {
            if (schema.propertyNames) errors.push(...validate(schema.propertyNames, key, `${path}{${key}}`));
            if (schema.properties?.[key]) errors.push(...validate(schema.properties[key], item, `${path}.${key}`));
            else if (schema.additionalProperties === false) errors.push(`${path}.${key}: not allowed`);
            else if (typeof schema.additionalProperties === 'object') errors.push(...validate(schema.additionalProperties, item, `${path}.${key}`));
        }
    }
    return errors;
}

const team = load('schemas/config.schema.json');
const personal = load('schemas/config.local.schema.json');
const record = load('schemas/sync.schema.json');

test('each schema declares draft 2020-12 and an object root', () => {
    for (const schema of [team, personal, record]) {
        assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
        assert.equal(schema.type, 'object');
        assert.ok(schema.title);
    }
});

test('an empty config is valid: every setting has a default', () => {
    assert.deepEqual(validate(team, {}), []);
    assert.deepEqual(validate(personal, {}), []);
});

test('every team setting in the spec has its documented options and a default', () => {
    const sync = team.properties.sync.properties;
    assert.deepEqual(Object.keys(sync.content_types.properties), ['game_data', 'scenes', 'entities']);
    for (const type of Object.values(sync.content_types.properties)) assert.deepEqual([type.type, type.default], ['boolean', true]);
    assert.deepEqual([sync.include.type, sync.exclude.type], ['array', 'array']);
    assert.deepEqual(sync.structural_changes.enum, ['all', 'elements_only']);
    assert.deepEqual(sync.removals.enum, ['propose', 'mark_missing', 'ignore']);
    assert.deepEqual(team.properties.offers.enum, ['once_per_session', 'never']);
    assert.deepEqual(team.properties.summary_detail.enum, ['counts', 'full_list']);
    assert.deepEqual(team.properties.scan_mode.enum, ['incremental', 'full']);
    assert.deepEqual(team.properties.open_review.enum, ['ask', 'always', 'never']);
    assert.equal(team.properties.open_review.default, 'ask');
    assert.equal(sync.category_map.type, 'object');
    for (const key of ['structural_changes', 'removals']) assert.ok(sync[key].enum.includes(sync[key].default), key);
});

test('every personal setting in the spec has its documented options and a default', () => {
    const props = personal.properties;
    assert.deepEqual(props.offers.enum, ['once_per_session', 'never']);
    assert.deepEqual(props.summary_detail.enum, ['counts', 'full_list']);
    assert.deepEqual(props.scan_mode.enum, ['incremental', 'full']);
    assert.deepEqual(props.open_review.enum, ['ask', 'always', 'never']);
    assert.deepEqual([props.offers.default, props.summary_detail.default, props.scan_mode.default, props.open_review.default], ['once_per_session', 'counts', 'incremental', 'ask']);
});

test('the shipped examples validate', () => {
    assert.deepEqual(validate(team, load('examples/config.json')), []);
    assert.deepEqual(validate(personal, load('examples/config.local.json')), []);
    assert.deepEqual(validate(record, load('examples/sync.json')), []);
});

test('the team file takes the preferences, and a record made by 1.0.0 still validates', () => {
    assert.deepEqual(validate(team, { offers: 'never', summary_detail: 'full_list', scan_mode: 'full', open_review: 'always' }), []);
    const v1 = { engine: 'unity', last_synced_at: '2026-11-20T15:04:05Z', entries: { k: { type: 'element', id: 812, hash: 'a'.repeat(64), state: 'linked' } } };
    assert.deepEqual(validate(record, v1), [], 'version 1 has no version, rev, spec or gdd_as_of');
    const v2 = { version: 2, engine: 'unity', gdd_as_of: '2026-11-20T15:04:05Z',
        entries: { k: { type: 'element', id: 812, rev: '7.3c1f0a9b2e4d', spec: '.gamescrye/design/goblin-812.md', state: 'linked' } } };
    assert.deepEqual(validate(record, v2), []);
    assert.ok(validate(record, { ...v2, version: 3 }).length > 0, 'unknown version');
    assert.ok(validate(record, { ...v2, gdd_as_of: 'yesterday' }).length > 0, 'cursor is a UTC timestamp');
    assert.ok(validate(team, { open_review: 'sometimes' }).length > 0, 'unknown open_review option');
});

test('mistakes are refused', () => {
    assert.ok(validate(team, { sync: { content_types: { sprites: true } } }).length > 0, 'unknown content type');
    assert.ok(validate(team, { sync: { removals: 'delete' } }).length > 0, 'unknown removal option');
    assert.ok(validate(team, { project_id: 'abc' }).length > 0, 'project id is a number');
    assert.ok(validate(personal, { offers: 'always' }).length > 0, 'unknown offers option');
    assert.ok(validate(record, { engine: 'unity', entries: { k: { type: 'sprite', id: 1, hash: 'x', state: 'linked' } } }).length > 0, 'unknown record type');
    assert.ok(validate(record, { engine: 'cryengine', entries: {} }).length > 0, 'unknown engine');
});
