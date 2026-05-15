import { renderMarkdown } from '../src/lib/renderMarkdown';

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

describe('renderMarkdown', () => {
  it('POSTs the text and gfm mode to the GitHub /markdown endpoint', async () => {
    const { calls, mockFetch } = recorder([{ body: '<p>x</p>' }]);
    await renderMarkdown('hi', 'tok', mockFetch);
    expect(calls[0].url).toBe('https://api.github.com/markdown');
    expect(calls[0].init?.method).toBe('POST');
    expect(JSON.parse(calls[0].init?.body as string)).toEqual({
      text: 'hi',
      mode: 'gfm',
    });
  });

  it('returns the response body as HTML', async () => {
    const { mockFetch } = recorder([{ body: '<p>rendered</p>' }]);
    await expect(renderMarkdown('x', 'tok', mockFetch)).resolves.toBe('<p>rendered</p>');
  });

  it('throws when GitHub returns a non-2xx status', async () => {
    const { mockFetch } = recorder([{ status: 500, body: 'boom' }]);
    await expect(renderMarkdown('x', 'tok', mockFetch)).rejects.toThrow(/500/);
  });

  it('sends a Bearer Authorization header', async () => {
    const { calls, mockFetch } = recorder([{ body: 'x' }]);
    await renderMarkdown('hi', 'mytoken', mockFetch);
    const headers = new Headers(calls[0].init?.headers);
    expect(headers.get('authorization')).toBe('Bearer mytoken');
  });
});
