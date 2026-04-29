import type { Response } from 'express';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Res,
} from '@nestjs/common';
import { generateSeoBodySchema } from './seo.schema';
import { SeoService } from './seo.service';

@Controller()
export class SeoController {
  constructor(private readonly seoService: SeoService) {}

  @Get('health')
  health(): { status: string; service: string } {
    return { status: 'ok', service: 'seo-generator' };
  }

  /**
   * SSE-поток: семантические события (не token-stream Flowise), т.к. structured output там без streaming.
   */
  @Post('generate-seo')
  async generateSeo(
    @Res({ passthrough: false }) res: Response,
    @Body() rawBody: unknown,
  ): Promise<void> {
    const parsed = generateSeoBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException({
        message: 'Некорректное тело запроса',
        issues: parsed.error.flatten(),
      });
    }

    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    const maybeFlush = res as Response & { flushHeaders?: () => void };
    maybeFlush.flushHeaders?.();

    await this.seoService.streamGenerate(res, parsed.data);
  }
}
