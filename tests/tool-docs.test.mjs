// docs/tools.md is the public tool reference, written from contract/tools.json by tool-docs.mjs. When the contract
// changes (McpToolContractTest with UPDATE_CONTRACT=1 in Gamescrye), rewrite it with:
//   UPDATE_DOCS=1 node --test tests/tool-docs.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { render, typeOf } from './tool-docs.mjs';

const KIT = process.env.AGENT_KIT_DIR || join(dirname(fileURLToPath(import.meta.url)), '..');
const contract = JSON.parse(readFileSync(join(KIT, 'contract/tools.json'), 'utf8'));
const path = join(KIT, 'docs/tools.md');

test('docs/tools.md is what the contract renders to', () => {
    const expected = render(contract);
    if (process.env.UPDATE_DOCS === '1') writeFileSync(path, expected);
    assert.equal(readFileSync(path, 'utf8'), expected, 'docs/tools.md is out of date: rerun with UPDATE_DOCS=1');
});

test('every published tool has its own section', () => {
    const docs = render(contract);
    for (const tool of contract.tools) assert.match(docs, new RegExp(`^## ${tool.name}$`, 'm'));
});

test('type summaries name choices, bounds and item types', () => {
    assert.equal(typeOf({ type: 'string', enum: ['a', 'b'] }), 'one of `a`, `b`');
    assert.equal(typeOf({ type: 'integer', minimum: 1 }), 'integer (1–∞)');
    assert.equal(typeOf({ type: 'array', items: { type: 'string', maxLength: 255 }, minItems: 1, maxItems: 200 }), 'array of string (0–255 chars) (1–200 items)');
});
