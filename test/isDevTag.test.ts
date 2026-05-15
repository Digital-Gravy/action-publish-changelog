import { isDevTag } from '../src/lib/isDevTag';

describe('isDevTag', () => {
  it('returns false when tag is empty', () => {
    expect(isDevTag('')).toBe(false);
  });

  it('returns true when tag has -dev-N suffix', () => {
    expect(isDevTag('1.4.19-dev-1')).toBe(true);
  });

  it('returns false when tag is an alpha prerelease', () => {
    expect(isDevTag('1.4.19-alpha-1')).toBe(false);
  });

  it('returns false when tag is a beta prerelease', () => {
    expect(isDevTag('1.4.19-beta-1')).toBe(false);
  });

  it('returns false when tag is an rc prerelease', () => {
    expect(isDevTag('1.4.19-rc-1')).toBe(false);
  });

  it('returns false when tag is a stable release', () => {
    expect(isDevTag('1.4.19')).toBe(false);
  });

  it('returns false when -dev suffix has no number', () => {
    expect(isDevTag('1.4.19-dev')).toBe(false);
  });
});
