export async function fetchReleaseBody(
  tag: string,
  repo: string,
  token: string,
  fetcher: typeof fetch = fetch
): Promise<string> {
  const res = await fetcher(`https://api.github.com/repos/${repo}/releases/tags/${tag}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
    },
  });
  if (!res.ok) throw new Error(`Release lookup failed: ${res.status}`);
  const data = (await res.json()) as { body: string };
  return data.body;
}
