import { Module } from '@nestjs/common';
import { FlowiseClient } from '../flowise/flowise.client';
import { SeoController } from './seo.controller';
import { SeoService } from './seo.service';

@Module({
  controllers: [SeoController],
  providers: [SeoService, FlowiseClient],
})
export class SeoModule {}
