import type { Response } from 'express';
import { Test } from '@nestjs/testing';
import { FlowiseClient } from '../flowise/flowise.client';
import { resetEnvCacheForTests } from '../config/env';
import { SeoService } from './seo.service';

function createMockResponse(): { res: Response; chunks: string[] } {
  const chunks: string[] = [];
  const res = {
    write: jest.fn((data: string | Uint8Array) => {
      chunks.push(
        typeof data === 'string' ? data : Buffer.from(data).toString('utf8'),
      );
      return true;
    }),
    end: jest.fn(),
    writableEnded: false,
  } as unknown as Response;

  return { res, chunks };
}

describe('SeoService', () => {
  beforeAll(() => {
    process.env.NODE_ENV = 'test';
    process.env.PORT = '3055';
    process.env.FLOWISE_BASE_URL = 'http://127.0.0.1:9';
    process.env.FLOWISE_CHATFLOW_ID = 'unit-flow';
    process.env.FLOWISE_TIMEOUT_MS = '8000';
    process.env.SSE_HEARTBEAT_MS = '60000';
  });

  beforeEach(() => {
    resetEnvCacheForTests();
  });

  const sampleOutput = {
    title: 'Wireless earbuds Pro',
    meta_description:
      'Lightweight Bluetooth earbuds with ANC and long battery life for daily commute.',
    h1: 'Wireless earbuds Pro — immersive sound',
    description:
      'Experience balanced audio and comfortable fit. Designed for calls and music on the go.',
    bullets: [
      'ANC for noisy environments',
      'All-day battery life',
      'Comfortable silicone tips',
    ],
  };

  it('streams done after valid Flowise payload', async () => {
    const predict = jest.fn().mockResolvedValue({
      text: JSON.stringify(sampleOutput),
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        SeoService,
        {
          provide: FlowiseClient,
          useValue: { predict },
        },
      ],
    }).compile();

    const svc = moduleRef.get(SeoService);
    const { res, chunks } = createMockResponse();

    await svc.streamGenerate(res, {
      product_name: 'Earbuds',
      category: 'Audio',
      keywords: ['wireless', 'ANC'],
    });

    const joined = chunks.join('');
    expect(predict).toHaveBeenCalled();
    expect(joined).toContain('event: done');
    expect(joined).toContain(sampleOutput.title);
  });

  it('emits EMPTY_RESPONSE when model text is empty', async () => {
    const predict = jest.fn().mockResolvedValue({ text: '   ' });

    const moduleRef = await Test.createTestingModule({
      providers: [
        SeoService,
        {
          provide: FlowiseClient,
          useValue: { predict },
        },
      ],
    }).compile();

    const svc = moduleRef.get(SeoService);
    const { res, chunks } = createMockResponse();

    await svc.streamGenerate(res, {
      product_name: 'Earbuds',
      category: 'Audio',
      keywords: 'wireless',
    });

    expect(chunks.join('')).toContain('"code":"EMPTY_RESPONSE"');
  });

  it('emits INVALID_JSON when model output is not JSON', async () => {
    const predict = jest.fn().mockResolvedValue({ text: 'plain text only' });

    const moduleRef = await Test.createTestingModule({
      providers: [
        SeoService,
        {
          provide: FlowiseClient,
          useValue: { predict },
        },
      ],
    }).compile();

    const svc = moduleRef.get(SeoService);
    const { res, chunks } = createMockResponse();

    await svc.streamGenerate(res, {
      product_name: 'Earbuds',
      category: 'Audio',
      keywords: 'wireless',
    });

    expect(chunks.join('')).toContain('"code":"INVALID_JSON"');
  });
});
