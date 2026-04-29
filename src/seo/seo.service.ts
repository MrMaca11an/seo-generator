import type { Response } from 'express';
import { Injectable } from '@nestjs/common';
import { getValidatedEnv } from '../config/env';
import { FlowiseClient } from '../flowise/flowise.client';
import { extractTextFromFlowisePrediction } from '../flowise/flowise-response';
import { extractJsonValue } from './json-extract';
import {
  FlowisePayloadError,
  mapIssuesToDetails,
  mapUnknownErrorToPayload,
  type SeoStreamErrorPayload,
} from './seo.errors';
import {
  normalizeKeywords,
  seoOutputSchema,
  type GenerateSeoBody,
  type SeoOutput,
} from './seo.schema';

function sseWrite(res: Response, event: string, payload: unknown): void {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

function buildQuestion(
  productName: string,
  category: string,
  keywords: string,
): string {
  return [
    'Сгенерируй SEO-метаданные для карточки товара.',
    `Товар: ${productName}`,
    `Категория: ${category}`,
    `Ключевые слова (каноническая строка): ${keywords}`,
    'Строго следуй JSON-схеме из structured output parser в Flowise.',
  ].join('\n');
}

@Injectable()
export class SeoService {
  constructor(private readonly flowise: FlowiseClient) {}

  async streamGenerate(res: Response, body: GenerateSeoBody): Promise<void> {
    const env = getValidatedEnv();
    const keywords = normalizeKeywords(body.keywords);
    const question = buildQuestion(body.product_name, body.category, keywords);

    sseWrite(res, 'start', {
      ok: true,
      timestamp: new Date().toISOString(),
    });

    const heartbeat = setInterval(() => {
      res.write(': sse-heartbeat\n\n');
    }, env.SSE_HEARTBEAT_MS);

    const stopHeartbeat = (): void => {
      clearInterval(heartbeat);
    };

    const safeEnd = (): void => {
      if (!res.writableEnded) {
        res.end();
      }
    };

    try {
      sseWrite(res, 'progress', { stage: 'calling_flowise' });

      const rawPayload = await this.flowise.predict({
        question,
        overrideVars: {
          product_name: body.product_name,
          category: body.category,
          keywords,
        },
      });

      sseWrite(res, 'progress', { stage: 'parsing_model_output' });

      const text = extractTextFromFlowisePrediction(rawPayload).trim();
      if (!text) {
        const payload: SeoStreamErrorPayload = {
          code: 'EMPTY_RESPONSE',
          message: 'Модель вернула пустой текст после structured output',
        };
        sseWrite(res, 'error', payload);
        return;
      }

      let parsedUnknown: unknown;
      try {
        parsedUnknown = extractJsonValue(text);
      } catch {
        const payload: SeoStreamErrorPayload = {
          code: 'INVALID_JSON',
          message: 'Не удалось извлечь валидный JSON из текста модели',
          details: { preview: text.slice(0, 400) },
        };
        sseWrite(res, 'error', payload);
        return;
      }

      const parsed = seoOutputSchema.safeParse(parsedUnknown);
      if (!parsed.success) {
        const payload: SeoStreamErrorPayload = {
          code: 'INVALID_SCHEMA',
          message: 'JSON не соответствует ожидаемой SEO-схеме',
          details: mapIssuesToDetails(parsed.error.issues),
        };
        sseWrite(res, 'error', payload);
        return;
      }

      const result: SeoOutput = parsed.data;

      sseWrite(res, 'progress', { stage: 'streaming_fields' });

      sseWrite(res, 'field', { field: 'title', value: result.title });
      sseWrite(res, 'field', {
        field: 'meta_description',
        value: result.meta_description,
      });
      sseWrite(res, 'field', { field: 'h1', value: result.h1 });
      sseWrite(res, 'field', {
        field: 'description',
        value: result.description,
      });
      sseWrite(res, 'field', { field: 'bullets', value: result.bullets });

      sseWrite(res, 'done', { result });
    } catch (error: unknown) {
      if (error instanceof FlowisePayloadError) {
        sseWrite(res, 'error', {
          code: 'INVALID_FLOWISE_PAYLOAD',
          message: error.message,
        } satisfies SeoStreamErrorPayload);
        return;
      }

      sseWrite(res, 'error', mapUnknownErrorToPayload(error));
    } finally {
      stopHeartbeat();
      safeEnd();
    }
  }
}
