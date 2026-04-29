import { normalizeKeywords } from './seo.schema';

describe('normalizeKeywords', () => {
  it('dedupes case-insensitively and trims', () => {
    expect(normalizeKeywords(['Foo', ' foo ', 'Bar'])).toBe('Foo, Bar');
  });

  it('splits string by comma semicolon newline', () => {
    expect(normalizeKeywords('foo; bar\nbaz, foo')).toBe('foo, bar, baz');
  });
});
