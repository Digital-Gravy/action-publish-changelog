import { splitChangelog } from '../src/lib/splitChangelog';

describe('splitChangelog', () => {
  it('returns empty summary and items when body is empty', () => {
    expect(splitChangelog('')).toEqual({ summary: '', items: '' });
  });

  it('returns whole body as summary when there are no bullets', () => {
    const body = 'Just a summary paragraph with no items.';
    expect(splitChangelog(body)).toEqual({ summary: body, items: '' });
  });

  it('splits summary from items at the first bullet line', () => {
    const body = 'Summary line.\n\n* **New:** feature one';
    expect(splitChangelog(body)).toEqual({
      summary: 'Summary line.\n\n',
      items: '* **New:** feature one',
    });
  });

  it('keeps every bullet line in items when there are multiple', () => {
    const body = 'Summary.\n\n* **New:** a\n* **Improvement:** b\n* **Fix:** c';
    const result = splitChangelog(body);
    expect(result.items).toBe('* **New:** a\n* **Improvement:** b\n* **Fix:** c');
  });

  it('returns empty summary when body starts with a bullet', () => {
    const body = '* **Fix:** only a fix';
    expect(splitChangelog(body)).toEqual({ summary: '', items: body });
  });
});
