// Scoring for the opt-in agent evaluation (client/bin/agent-kit-eval.mjs): no model, no network, tested by
// eval.test.mjs. A fixture's expected.json lists the records a correct scan finds, each with its sync key.

/**
 * Compare what an agent proposed for a fixture with the records it should have found. A record matches on its type and
 * sync key together, so the right key on the wrong type is both missing and extra. Only creates and updates with a key
 * are scored; items without a key, repeated keys and deletes are counted beside the score.
 *
 * @param {{ records: Array<{ type: string, sync_key: string }> }} expected The fixture's expected.json.
 * @param {Array<{ action: string, type: string, sync_key?: string }>} items Every item of the agent's proposals, as get_proposal lists them.
 * @returns {{ precision: number|null, recall: number, matched: number, missing: string[], extra: string[], unkeyed: number, duplicates: number, deletes: number }}
 *   precision is null when nothing was proposed.
 */
export function compareProposal(expected, items) {
    const label = (record) => `${record.type} ${record.sync_key}`;
    const wanted = new Set(expected.records.map(label));
    const proposed = new Set();
    let unkeyed = 0;
    let duplicates = 0;
    let deletes = 0;
    for (const item of items) {
        if (item.action === 'delete') deletes += 1;
        else if (!item.sync_key) unkeyed += 1;
        else if (proposed.has(label(item))) duplicates += 1;
        else proposed.add(label(item));
    }
    const matched = [...proposed].filter((key) => wanted.has(key)).length;

    return {
        precision: proposed.size ? matched / proposed.size : null,
        recall: wanted.size ? matched / wanted.size : 0,
        matched,
        missing: [...wanted].filter((key) => !proposed.has(key)),
        extra: [...proposed].filter((key) => !wanted.has(key)),
        unkeyed,
        duplicates,
        deletes,
    };
}
