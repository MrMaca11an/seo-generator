import { Injectable } from '@nestjs/common';
import { getValidatedEnv } from '../config/env';
import { FlowiseHttpError, FlowisePayloadError } from '../seo/seo.errors';

export interface FlowisePredictArgs {
  question: string;
  /** Передаётся в Prediction API как overrideConfig.vars */
  overrideVars: Record<string, string>;
}

function parseJsonBody(bodyText: string): unknown {
  try {
    return JSON.parse(bodyText) as unknown;
  } catch {
    throw new FlowisePayloadError(
      'Тело успешного ответа Flowise не является валидным JSON',
    );
  }
}

@Injectable()
export class FlowiseClient {
  async predict(args: FlowisePredictArgs): Promise<unknown> {
    const env = getValidatedEnv();
    const base = env.FLOWISE_BASE_URL.replace(/\/$/, '');
    const url = `${base}/api/v1/prediction/${encodeURIComponent(env.FLOWISE_CHATFLOW_ID)}`;

    const controller = new AbortController();
    const timeoutMs = env.FLOWISE_TIMEOUT_MS;
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (env.FLOWISE_API_KEY) {
        headers.Authorization = `Bearer ${env.FLOWISE_API_KEY}`;
      }

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          question: args.question,
          streaming: false,
          overrideConfig: {
            vars: args.overrideVars,
          },
        }),
        signal: controller.signal,
      });

      const rawText = await res.text();
      if (!res.ok) {
        throw new FlowiseHttpError(res.status, rawText.slice(0, 2000));
      }

      return parseJsonBody(rawText);
    } finally {
      clearTimeout(timer);
    }
  }
}
