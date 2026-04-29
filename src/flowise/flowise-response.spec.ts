import { extractTextFromFlowisePrediction } from './flowise-response';

describe('extractTextFromFlowisePrediction', () => {
  it('prefers text field', () => {
    expect(extractTextFromFlowisePrediction({ text: ' hello ' })).toBe(
      ' hello ',
    );
  });

  it('returns empty text field without throwing', () => {
    expect(extractTextFromFlowisePrediction({ text: '' })).toBe('');
  });

  it('serializes json object', () => {
    expect(extractTextFromFlowisePrediction({ json: { a: 1 } })).toBe(
      '{"a":1}',
    );
  });

  it('throws when nothing usable is present', () => {
    expect(() => extractTextFromFlowisePrediction({})).toThrow();
  });
});
