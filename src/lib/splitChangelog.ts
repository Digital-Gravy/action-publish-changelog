export type SplitResult = { summary: string; items: string };

export function splitChangelog(body: string): SplitResult {
  const lines = body.split('\n');
  const firstBullet = lines.findIndex((line) => line.startsWith('* **'));
  if (firstBullet < 0) return { summary: body, items: '' };
  const summaryLines = lines.slice(0, firstBullet);
  const summary = summaryLines.length ? summaryLines.join('\n') + '\n' : '';
  const items = lines.slice(firstBullet).join('\n');
  return { summary, items };
}
