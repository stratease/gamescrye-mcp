// The agent evaluation's scoring (client/bin/agent-kit-eval.mjs, docs/features/mcp.md "Agent evaluation"): what an agent
// proposed for a fixture, against the fixture's expected.json, as precision and recall over (type, sync_key), with the
// misses and extras listed. Canned proposals only; nothing here calls a model. Run: node --test agent-kit/tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareProposal } from './eval-compare.mjs';

const KIT = process.env.AGENT_KIT_DIR || join(dirname(fileURLToPath(import.meta.url)), '..');
const expected = JSON.parse(readFileSync(join(KIT, 'fixtures/godot/expected.json'), 'utf8'));
/** A proposal item for an expected record, as get_proposal returns it. */
const item = (record, extra = {}) => ({ ref: record.name, action: 'create', type: record.type, sync_key: record.sync_key, state: 'pending', ...extra });

test('a proposal with every expected record scores 1 and 1', () => {
    const score = compareProposal(expected, expected.records.map((record) => item(record)));
    assert.equal(score.precision, 1);
    assert.equal(score.recall, 1);
    assert.deepEqual(score.missing, []);
    assert.deepEqual(score.extra, []);
});

test('a missed record lowers recall and is named', () => {
    const [goblin, ...rest] = expected.records;
    const score = compareProposal(expected, rest.map((record) => item(record)));
    assert.equal(score.precision, 1);
    assert.equal(score.recall, (expected.records.length - 1) / expected.records.length);
    assert.deepEqual(score.missing, [`${goblin.type} ${goblin.sync_key}`]);
});

test('a record that is not in the game lowers precision and is named', () => {
    const noise = { ref: 'cache', action: 'create', type: 'element', sync_key: 'res://.godot/imported/cache.tres', state: 'pending' };
    const score = compareProposal(expected, [...expected.records.map((record) => item(record)), noise]);
    assert.equal(score.recall, 1);
    assert.equal(score.precision, expected.records.length / (expected.records.length + 1));
    assert.deepEqual(score.extra, ['element res://.godot/imported/cache.tres']);
});

test('the right key on the wrong type counts as both a miss and an extra', () => {
    const [goblin, ...rest] = expected.records;
    const score = compareProposal(expected, [item(goblin, { type: 'category' }), ...rest.map((record) => item(record))]);
    assert.deepEqual(score.missing, [`element ${goblin.sync_key}`]);
    assert.deepEqual(score.extra, [`category ${goblin.sync_key}`]);
});

test('items without a key, duplicates and deletes are reported, not scored as records', () => {
    const records = expected.records.map((record) => item(record));
    const score = compareProposal(expected, [...records, records[0], { ref: 'x', action: 'create', type: 'element', state: 'pending' },
        { ref: 'y', action: 'delete', type: 'element', sync_key: 'uid://gone', state: 'pending' }]);
    assert.equal(score.precision, 1);
    assert.equal(score.recall, 1);
    assert.equal(score.unkeyed, 1);
    assert.equal(score.duplicates, 1);
    assert.equal(score.deletes, 1);
});

test('nothing proposed scores 0 recall and no precision', () => {
    const score = compareProposal(expected, []);
    assert.equal(score.recall, 0);
    assert.equal(score.precision, null);
});
