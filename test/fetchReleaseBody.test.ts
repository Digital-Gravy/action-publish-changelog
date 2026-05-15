import { fetchReleaseBody } from '../src/lib/fetchReleaseBody';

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

describe('fetchReleaseBody', () => {
  it('GETs /releases/tags/:tag and returns the body field', async () => {
    const { calls, mockFetch } = recorder([{ body: '{"body":"md content"}' }]);
    await expect(fetchReleaseBody('1.4.19', 'a/b', 'tok', mockFetch)).resolves.toBe('md content');
    expect(calls[0].url).toBe('https://api.github.com/repos/a/b/releases/tags/1.4.19');
  });

  it('throws when the release lookup returns non-2xx', async () => {
    const { mockFetch } = recorder([{ status: 404, body: 'nf' }]);
    await expect(fetchReleaseBody('1.4.99', 'a/b', 'tok', mockFetch)).rejects.toThrow(/404/);
  });
});
