import { FlowisePayloadError } from '../seo/seo.errors';

/**
 * Достаёт текст ответа из типичного JSON Prediction API Flowise.
 * Поля могут отличаться по версии — порядок проверки важен.
 */
export function extractTextFromFlowisePrediction(payload: unknown): string {
  if (payload === null || typeof payload !== 'object') {
    throw new FlowisePayloadError('Ответ Flowise не является JSON-объектом');
  }

  const p = payload as Record<string, unknown>;

  if ('text' in p && typeof p.text === 'string') {
    return p.text;
  }

  if ('answer' in p && typeof p.answer === 'string') {
    return p.answer;
  }

  if ('data' in p && typeof p.data === 'string') {
    return p.data;
  }

  if (p.json !== undefined) {
    if (typeof p.json === 'string') return p.json;
    return JSON.stringify(p.json);
  }

  throw new FlowisePayloadError(
    'В ответе Flowise не найдено ни text, ни json — проверьте версию Flowise и chatflow',
  );
}
