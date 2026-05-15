export async function renderMarkdown(
  text: string,
  token: string,
  fetcher: typeof fetch = fetch
): Promise<string> {
  const res = await fetcher('https://api.github.com/markdown', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text, mode: 'gfm' }),
  });
  if (!res.ok) throw new Error(`GitHub /markdown returned ${res.status}`);
  return res.text();
}
