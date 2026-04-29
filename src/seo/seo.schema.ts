import { z } from 'zod';

/** Тело POST /api/generate-seo */
export const generateSeoBodySchema = z.object({
  product_name: z.string().min(1).max(500),
  category: z.string().min(1).max(300),
  keywords: z.union([
    z.string().min(1).max(4000),
    z.array(z.string().min(1)).min(1).max(80),
  ]),
});

export type GenerateSeoBody = z.infer<typeof generateSeoBodySchema>;

/** Ответ LLM после structured output parser в Flowise */
export const seoOutputSchema = z.object({
  title: z.string().min(1).max(120),
  meta_description: z.string().min(1).max(160),
  h1: z.string().min(1).max(160),
  description: z.string().min(20).max(12000),
  bullets: z.array(z.string().min(1).max(240)).min(3).max(8),
});

export type SeoOutput = z.infer<typeof seoOutputSchema>;

export function normalizeKeywords(
  keywords: GenerateSeoBody['keywords'],
): string {
  const rawParts =
    typeof keywords === 'string'
      ? keywords
          .split(/[,;\n]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : keywords.map((k) => k.trim()).filter(Boolean);

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const p of rawParts) {
    const key = p.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(p);
    }
  }
  return unique.join(', ');
}
