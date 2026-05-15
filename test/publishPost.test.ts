import { publishPost } from '../src/lib/publishPost';

type Call = { url: string; init?: RequestInit };

function recorder(responses: Array<{ status?: number; body: string }>) {
  const calls: Call[] = [];
  let i = 0;
  const mockFetch = (async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const r = responses[i++] ?? responses[responses.length - 1];
    return new Response(r.body, { status: r.status ?? 200 });
  }) as unknown as typeof fetch;
  return { calls, mockFetch };
}

const basePost = {
  baseUrl: 'https://example.com',
  username: 'bot',
  appPassword: 'xxx',
  cptSlug: 'changelog',
  acfField: 'changelog_list',
  tag: '1.4.19',
  slug: '1-4-19',
  summaryHtml: '<p>Summary.</p>',
  itemsHtml: '<ul><li>x</li></ul>',
};

describe('publishPost', () => {
  it('GETs the lookup endpoint with slug query before writing', async () => {
    const { calls, mockFetch } = recorder([{ body: '[]' }, { body: '{"id":42}' }]);
    await publishPost({ ...basePost, fetcher: mockFetch });
    expect(calls[0].url).toBe('https://example.com/wp-json/wp/v2/changelog?slug=1-4-19&status=any');
    expect(calls[0].init?.method ?? 'GET').toBe('GET');
  });

  it('POSTs a create request with full payload when lookup is empty', async () => {
    const { calls, mockFetch } = recorder([{ body: '[]' }, { body: '{"id":42}' }]);
    await publishPost({ ...basePost, fetcher: mockFetch });
    expect(calls[1].url).toBe('https://example.com/wp-json/wp/v2/changelog');
    expect(calls[1].init?.method).toBe('POST');
    expect(JSON.parse(calls[1].init?.body as string)).toEqual({
      title: '1.4.19',
      slug: '1-4-19',
      content: '<p>Summary.</p>',
      status: 'publish',
      acf: { changelog_list: '<ul><li>x</li></ul>' },
    });
  });

  it('uses the cpt_slug param in URLs', async () => {
    const { calls, mockFetch } = recorder([{ body: '[]' }, { body: '{"id":1}' }]);
    await publishPost({ ...basePost, cptSlug: 'release_notes', fetcher: mockFetch });
    expect(calls[0].url).toContain('/wp-json/wp/v2/release_notes?slug=');
    expect(calls[1].url).toBe('https://example.com/wp-json/wp/v2/release_notes');
  });

  it('uses the acf_field param as the key in the acf payload', async () => {
    const { calls, mockFetch } = recorder([{ body: '[]' }, { body: '{"id":1}' }]);
    await publishPost({ ...basePost, acfField: 'release_items', fetcher: mockFetch });
    const payload = JSON.parse(calls[1].init?.body as string);
    expect(payload.acf).toEqual({ release_items: '<ul><li>x</li></ul>' });
  });

  it('returns action=created with the new post id on a create', async () => {
    const { mockFetch } = recorder([{ body: '[]' }, { body: '{"id":99}' }]);
    await expect(publishPost({ ...basePost, fetcher: mockFetch })).resolves.toEqual({
      action: 'created',
      id: 99,
    });
  });

  it('POSTs to /<cpt>/:id when a post with the slug exists', async () => {
    const { calls, mockFetch } = recorder([{ body: '[{"id":17}]' }, { body: '{"id":17}' }]);
    await publishPost({ ...basePost, fetcher: mockFetch });
    expect(calls[1].url).toBe('https://example.com/wp-json/wp/v2/changelog/17');
    expect(calls[1].init?.method).toBe('POST');
  });

  it('returns action=updated with the existing post id on an update', async () => {
    const { mockFetch } = recorder([{ body: '[{"id":17}]' }, { body: '{"id":17}' }]);
    await expect(publishPost({ ...basePost, fetcher: mockFetch })).resolves.toEqual({
      action: 'updated',
      id: 17,
    });
  });

  it('sends Basic Authorization on every request', async () => {
    const { calls, mockFetch } = recorder([{ body: '[]' }, { body: '{"id":1}' }]);
    await publishPost({
      ...basePost,
      username: 'bot',
      appPassword: 'pw',
      fetcher: mockFetch,
    });
    const expected = 'Basic ' + Buffer.from('bot:pw').toString('base64');
    for (const c of calls) {
      expect(new Headers(c.init?.headers).get('authorization')).toBe(expected);
    }
  });

  it('throws when the lookup returns non-2xx', async () => {
    const { mockFetch } = recorder([{ status: 500, body: 'err' }]);
    await expect(publishPost({ ...basePost, fetcher: mockFetch })).rejects.toThrow(/500/);
  });

  it('throws when the write returns non-2xx', async () => {
    const { mockFetch } = recorder([{ body: '[]' }, { status: 403, body: 'denied' }]);
    await expect(publishPost({ ...basePost, fetcher: mockFetch })).rejects.toThrow(/403/);
  });

  it('uses the status param in the payload when provided', async () => {
    const { calls, mockFetch } = recorder([{ body: '[]' }, { body: '{"id":1}' }]);
    await publishPost({ ...basePost, status: 'draft', fetcher: mockFetch });
    expect(JSON.parse(calls[1].init?.body as string).status).toBe('draft');
  });
});
