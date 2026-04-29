import { extractJsonValue } from './json-extract';

describe('extractJsonValue', () => {
  it('parses raw JSON object', () => {
    const raw = '{"a":1}';
    expect(extractJsonValue(raw)).toEqual({ a: 1 });
  });

  it('parses fenced JSON', () => {
    const raw = 'Here:\n```json\n{"x":"y"}\n```';
    expect(extractJsonValue(raw)).toEqual({ x: 'y' });
  });

  it('extracts embedded JSON object', () => {
    const raw = 'Prefix {"title":"x"} suffix';
    expect(extractJsonValue(raw)).toEqual({ title: 'x' });
  });

  it('throws on empty', () => {
    expect(() => extractJsonValue('   ')).toThrow();
  });
});
