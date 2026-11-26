// Renders docs/tools.md from contract/tools.json (the server's tools/list), so the public tool reference can never
// disagree with what the server publishes. tool-docs.test.mjs compares the file with this output.

/** Escape text for one Markdown table cell. */
const cell = (text) => String(text ?? '').replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim();

/** A short type summary of one JSON Schema property: its type, choices, bounds and item type. */
export function typeOf(schema = {}) {
    if (schema.enum) return `one of ${schema.enum.map((value) => `\`${value}\``).join(', ')}`;
    const types = [schema.type ?? (schema.oneOf || schema.anyOf ? 'any of several shapes' : 'any')].flat();
    let text = types.join(' or ');
    if (types.includes('array')) {
        text = `array of ${schema.items ? typeOf(schema.items) : 'any'}`;
        const { minItems: min, maxItems: max } = schema;
        if (min !== undefined || max !== undefined) text += ` (${min ?? 0}–${max ?? '∞'} items)`;
        return text;
    }
    const bounds = [];
    if (schema.minLength !== undefined || schema.maxLength !== undefined) bounds.push(`${schema.minLength ?? 0}–${schema.maxLength ?? '∞'} chars`);
    if (schema.minimum !== undefined || schema.maximum !== undefined) bounds.push(`${schema.minimum ?? '-∞'}–${schema.maximum ?? '∞'}`);
    if (schema.format) bounds.push(schema.format);
    if (schema.pattern) bounds.push(`pattern \`${schema.pattern}\``);
    return bounds.length ? `${text} (${bounds.join(', ')})` : text;
}

/** The input table of one tool. */
function inputTable(schema = {}) {
    const properties = Object.entries(schema.properties ?? {});
    if (!properties.length) return 'No input.';
    const required = new Set(schema.required ?? []);
    return ['| Field | Type | Required | Notes |', '| --- | --- | --- | --- |',
        ...properties.map(([name, property]) => `| \`${name}\` | ${cell(typeOf(property))} | ${required.has(name) ? 'yes' : ''} | ${cell(property.description)} |`)].join('\n');
}

/** The tool's kind as the reference states it, from its annotations. */
const kind = (tool) => (tool.annotations?.readOnlyHint ? 'Read-only' : 'Writes (needs `mcp:write`)');

/** The whole docs/tools.md for a contract. */
export function render(contract) {
    const tools = [...contract.tools].sort((a, b) => a.name.localeCompare(b.name));
    const lines = [
        '# Tools',
        '',
        'Every tool the Gamescrye MCP server offers. This page is generated from [contract/tools.json](../contract/tools.json), the server\'s own `tools/list`, so do not edit it by hand. [server.md](server.md) explains sign-in, limits and refusals.',
        '',
        'Every project-scoped tool takes a `project_id` from `list_projects` and refuses a project the connection cannot reach. Each result is `structuredContent` (an object) with the same JSON as one text block. A refusal is `isError: true` with `{ code, message }`. No tool reaches outside Gamescrye.',
        '',
        '| Tool | Title | Kind |',
        '| --- | --- | --- |',
        ...tools.map((tool) => `| [\`${tool.name}\`](#${tool.name}) | ${cell(tool.title)} | ${kind(tool)} |`),
    ];
    for (const tool of tools) {
        const output = Object.keys(tool.outputSchema?.properties ?? {});
        lines.push('', `## ${tool.name}`, '', `**${tool.title}** · ${kind(tool)}`, '', tool.description.trim(), '', '**Input**', '', inputTable(tool.inputSchema), '',
            `**Output:** ${output.length ? output.map((name) => `\`${name}\``).join(', ') : 'an object'}.`);
    }
    return `${lines.join('\n')}\n`;
}
