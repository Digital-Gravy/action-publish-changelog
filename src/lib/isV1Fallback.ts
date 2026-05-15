export function isV1Fallback(body: string): boolean {
  return body.startsWith('<details');
}
