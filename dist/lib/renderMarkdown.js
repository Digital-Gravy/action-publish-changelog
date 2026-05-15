"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderMarkdown = renderMarkdown;
async function renderMarkdown(text, token, fetcher = fetch) {
    const res = await fetcher('https://api.github.com/markdown', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text, mode: 'gfm' }),
    });
    if (!res.ok)
        throw new Error(`GitHub /markdown returned ${res.status}`);
    return res.text();
}
