import { isV1Fallback } from '../src/lib/isV1Fallback';

describe('isV1Fallback', () => {
  it('returns false when body is empty', () => {
    expect(isV1Fallback('')).toBe(false);
  });

  it('returns true when body starts with a <details> tag', () => {
    expect(isV1Fallback('<details><summary>x</summary>y</details>')).toBe(true);
  });

  it('returns false when body is markdown with no leading HTML', () => {
    expect(isV1Fallback('Summary paragraph.\n\n* **New:** feature')).toBe(false);
  });
});
