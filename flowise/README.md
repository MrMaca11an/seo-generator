# Flowise: SEO Description Generator

Этот каталог содержит артефакты для ручной сборки chatflow в Flowise. Экспортированный JSON нужно сохранить как `seo-description.chatflow.json` в этой же папке (или заменить файл после экспорта).

## Узлы (рекомендуемая схема)

1. **Prompt Template** — текст промпта возьмите из [`prompt-template.txt`](prompt-template.txt). Переменные Flowise: `{{$vars.product_name}}`, `{{$vars.category}}`, `{{$vars.keywords}}`.
2. **Chat Model** — любая chat-модель с надёжным следованием инструкциям (например GPT-4.x / Claude / Mistral — по вашему API в Flowise).
3. **Structured Output Parser**
   - предпочтительно **Advanced Structured Output Parser** с Zod-схемой как в [`seo-output.zod.ts`](seo-output.zod.ts) (или эквивалент через UI).
   - целевой JSON: `{ "title", "meta_description", "h1", "description", "bullets" }`.
4. Соедините цепочку: Prompt Template → Chat Model → Structured Output Parser → Output.

## Переменные через API

NestJS передаёт значения в Prediction API так:

```json
{
  "overrideConfig": {
    "vars": {
      "product_name": "...",
      "category": "...",
      "keywords": "..."
    }
  }
}
```

В Flowise должны существовать Variables с теми же именами **или** они подставятся через `overrideConfig.vars` (см. документацию Flowise: Variables / override).

## Экспорт

В UI Flowise: Chatflows → нужный flow → меню → **Export**. Сохраните файл как `seo-description.chatflow.json` сюда же.

## Импорт для проверки

Chatflows → **Import** → выберите экспортированный JSON → получите `FLOWISE_CHATFLOW_ID` из URL или списка chatflow.
