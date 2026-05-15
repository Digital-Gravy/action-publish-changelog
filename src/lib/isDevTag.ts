export function isDevTag(tag: string): boolean {
  return /-dev-\d+$/.test(tag);
}
