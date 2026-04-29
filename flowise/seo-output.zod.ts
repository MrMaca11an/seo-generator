/**
 * Ориентир для Advanced Structured Output Parser (Zod) в Flowise.
 * Дублируйте поля в UI парсера; при изменении — синхронизируйте seoOutputSchema в Nest (`src/seo/seo.schema.ts`).
 */
import { z } from 'zod';

export const seoOutputZod = z.object({
  title: z.string().min(1).max(120),
  meta_description: z.string().min(1).max(160),
  h1: z.string().min(1).max(160),
  description: z.string().min(20).max(12000),
  bullets: z.array(z.string().min(1).max(240)).min(3).max(8),
});

export type SeoOutput = z.infer<typeof seoOutputZod>;
