import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { resetEnvCacheForTests } from '../src/config/env';

describe('SEO generator (e2e)', () => {
  let app: INestApplication;

  const validSeo = {
    title: 'Wireless earbuds Pro',
    meta_description:
      'Lightweight Bluetooth earbuds with ANC and long battery life for daily commute and travel.',
    h1: 'Wireless earbuds Pro — immersive sound',
    description:
      'Experience balanced audio and comfortable fit. Designed for calls and music on the go.',
    bullets: [
      'ANC for noisy environments',
      'All-day battery life',
      'Comfortable silicone tips',
    ],
  };

  function listenTarget(application: INestApplication): Server {
    return application.getHttpServer() as Server;
  }

  beforeAll(() => {
    process.env.NODE_ENV = 'test';
    process.env.PORT = '3060';
    process.env.FLOWISE_BASE_URL = 'http://127.0.0.1:9';
    process.env.FLOWISE_CHATFLOW_ID = 'e2e-flow';
    process.env.FLOWISE_TIMEOUT_MS = '8000';
    process.env.SSE_HEARTBEAT_MS = '60000';
  });

  beforeEach(async () => {
    resetEnvCacheForTests();

    jest.spyOn(global, 'fetch').mockImplementation(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            text: JSON.stringify(validSeo),
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    jest.restoreAllMocks();
  });

  it('GET /api/health returns ok', async () => {
    const res = await request(listenTarget(app)).get('/api/health').expect(200);
    expect(res.body).toEqual(
      expect.objectContaining({
        status: 'ok',
        service: 'seo-generator',
      }),
    );
  });

  it('POST /api/generate-seo streams SSE events ending with done', async () => {
    const res = await request(listenTarget(app))
      .post('/api/generate-seo')
      .send({
        product_name: 'Earbuds',
        category: 'Audio',
        keywords: ['wireless', 'ANC'],
      })
      .expect(200)
      .expect('Content-Type', /text\/event-stream/);

    expect(res.text).toContain('event: done');
    expect(res.text).toContain(validSeo.title);
    expect(global.fetch).toHaveBeenCalled();
  });

  it('POST /api/generate-seo returns 400 on invalid body', async () => {
    await request(listenTarget(app))
      .post('/api/generate-seo')
      .send({
        product_name: '',
        category: 'Audio',
        keywords: 'x',
      })
      .expect(400);
  });
});
