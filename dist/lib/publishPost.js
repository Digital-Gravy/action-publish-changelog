"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.publishPost = publishPost;
async function publishPost(params) {
    const fetcher = params.fetcher ?? fetch;
    const auth = 'Basic ' + Buffer.from(`${params.username}:${params.appPassword}`).toString('base64');
    const headers = {
        Authorization: auth,
        'Content-Type': 'application/json',
    };
    const api = `${params.baseUrl}/wp-json/wp/v2/${params.cptSlug}`;
    const lookupRes = await fetcher(`${api}?slug=${params.slug}&status=any`, { headers });
    if (!lookupRes.ok) {
        throw new Error(`Changelog lookup failed: ${lookupRes.status}`);
    }
    const existing = (await lookupRes.json());
    const existingId = existing[0]?.id;
    const payload = {
        title: params.tag,
        slug: params.slug,
        content: params.summaryHtml,
        status: params.status ?? 'publish',
        acf: { [params.acfField]: params.itemsHtml },
    };
    const writeUrl = existingId ? `${api}/${existingId}` : api;
    const writeRes = await fetcher(writeUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
    });
    if (!writeRes.ok) {
        throw new Error(`Changelog write failed: ${writeRes.status}`);
    }
    const written = (await writeRes.json());
    return {
        action: existingId ? 'updated' : 'created',
        id: written.id,
    };
}
