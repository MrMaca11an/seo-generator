import type { ZodIssue } from 'zod';

export type SeoStreamErrorCode =
  | 'TIMEOUT'
  | 'UPSTREAM_HTTP'
  | 'UPSTREAM_UNAVAILABLE'
  | 'EMPTY_RESPONSE'
  | 'INVALID_JSON'
  | 'INVALID_SCHEMA'
  | 'INVALID_FLOWISE_PAYLOAD';

export interface SeoStreamErrorPayload {
  code: SeoStreamErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

export class FlowiseHttpError extends Error {
  readonly status: number;

  readonly bodySnippet: string;

  constructor(status: number, bodySnippet: string) {
    super(`Flowise HTTP ${status}`);
    this.name = 'FlowiseHttpError';
    this.status = status;
    this.bodySnippet = bodySnippet;
  }
}

export class FlowisePayloadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FlowisePayloadError';
  }
}

export function mapIssuesToDetails(
  issues: ZodIssue[],
): Record<string, unknown> {
  return {
    issues: issues.map((i) => ({
      path: i.path.join('.'),
      message: i.message,
      code: i.code,
    })),
  };
}

export function mapUnknownErrorToPayload(
  error: unknown,
): SeoStreamErrorPayload {
  if (error instanceof FlowiseHttpError) {
    return {
      code: 'UPSTREAM_HTTP',
      message: 'Ошибка HTTP при вызове Flowise Prediction API',
      details: { status: error.status, bodySnippet: error.bodySnippet },
    };
  }

  if (error instanceof FlowisePayloadError) {
    return {
      code: 'INVALID_FLOWISE_PAYLOAD',
      message: error.message,
    };
  }

  if (error instanceof SyntaxError) {
    return {
      code: 'INVALID_JSON',
      message: 'Не удалось распарсить JSON из ответа модели',
      details: { reason: error.message },
    };
  }

  if (error instanceof Error) {
    if (error.name === 'AbortError') {
      return {
        code: 'TIMEOUT',
        message: 'Превышен таймаут ожидания ответа от Flowise',
      };
    }

    const msg = error.message.toLowerCase();
    if (
      msg.includes('fetch failed') ||
      msg.includes('econnrefused') ||
      msg.includes('enotfound') ||
      msg.includes('socket')
    ) {
      return {
        code: 'UPSTREAM_UNAVAILABLE',
        message: 'Не удалось достучаться до Flowise (сеть или DNS)',
        details: { reason: error.message },
      };
    }
  }

  return {
    code: 'UPSTREAM_UNAVAILABLE',
    message: 'Неизвестная ошибка при генерации SEO',
    details: { reason: error instanceof Error ? error.message : String(error) },
  };
}
