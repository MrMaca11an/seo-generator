/**
 * Извлекает JSON из ответа модели: чистый JSON, fenced ```json или первый объект {...}.
 */
export function extractJsonValue(raw: string): unknown {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new SyntaxError('empty_json_text');
  }

  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence?.[1]) {
      return JSON.parse(fence[1].trim()) as unknown;
    }

    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1)) as unknown;
    }

    throw new SyntaxError('invalid_json_text');
  }
}
