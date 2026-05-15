"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchReleaseBody = fetchReleaseBody;
async function fetchReleaseBody(tag, repo, token, fetcher = fetch) {
    const res = await fetcher(`https://api.github.com/repos/${repo}/releases/tags/${tag}`, {
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
        },
    });
    if (!res.ok)
        throw new Error(`Release lookup failed: ${res.status}`);
    const data = (await res.json());
    return data.body;
}
