export type PublishPostParams = {
  baseUrl: string;
  username: string;
  appPassword: string;
  cptSlug: string;
  acfField: string;
  tag: string;
  slug: string;
  summaryHtml: string;
  itemsHtml: string;
  status?: 'publish' | 'draft';
  fetcher?: typeof fetch;
};

export type PublishPostResult = {
  action: 'created' | 'updated';
  id: number;
};

export async function publishPost(params: PublishPostParams): Promise<PublishPostResult> {
  const fetcher = params.fetcher ?? fetch;
  const auth =
    'Basic ' + Buffer.from(`${params.username}:${params.appPassword}`).toString('base64');
  const headers = {
    Authorization: auth,
    'Content-Type': 'application/json',
  };
  const api = `${params.baseUrl}/wp-json/wp/v2/${params.cptSlug}`;

  const lookupRes = await fetcher(`${api}?slug=${params.slug}&status=any`, { headers });
  if (!lookupRes.ok) {
    throw new Error(`Changelog lookup failed: ${lookupRes.status}`);
  }
  const existing = (await lookupRes.json()) as Array<{ id: number }>;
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
  const written = (await writeRes.json()) as { id: number };

  return {
    action: existingId ? 'updated' : 'created',
    id: written.id,
  };
}
