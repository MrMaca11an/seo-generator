# SEO Description Generator

Standalone NestJS-сервис для тестового задания: принимает параметры товара и через **Flowise Prediction API** получает структурированный JSON `{ title, meta_description, h1, description, bullets }`, затем отдаёт клиенту **SSE** по смысловым блокам (поля), а не по токенам — потому что structured output в Flowise не совмещается с upstream token-streaming.

## Требования

- Node.js 18+
- Развёрнутый Flowise с импортированным chatflow (см. [`flowise/README.md`](flowise/README.md))

## Установка

```bash
npm install
cp .env.example .env
```

Заполните `.env`: `FLOWISE_BASE_URL`, `FLOWISE_CHATFLOW_ID`, при необходимости `FLOWISE_API_KEY`.

## Запуск

```bash
npm run start:dev
```

Проверка: `GET http://localhost:3000/api/health`

## API

`POST /api/generate-seo`

Тело:

```json
{
  "product_name": "Wireless earbuds Pro",
  "category": "Audio",
  "keywords": ["ANC", "Bluetooth"]
}
```

`keywords` можно передать строкой или массивом строк.

Ответ: `Content-Type: text/event-stream` — события `start`, `progress`, `field`, `done` или `error`.

Пример (curl):

```bash
curl -N -X POST http://localhost:3000/api/generate-seo ^
  -H "Content-Type: application/json" ^
  -d "{\"product_name\":\"Test\",\"category\":\"Cat\",\"keywords\":\"a,b\"}"
```

## Тесты и качество

```bash
npm test
npm run test:e2e
npm run build
npx eslint "{src,test}/**/*.ts" --max-warnings 0
npm run format
```

## Структура

- `src/seo/` — контроллер, сервис, схемы Zod, ошибки SSE
- `src/flowise/` — HTTP-клиент к Flowise Prediction API
- `flowise/` — промпт, ориентир Zod для парсера в Flowise, заглушка экспорта chatflow

## Лицензия

MIT.

## Публикация на GitHub (открытый репозиторий)

CLI `gh` на машине может быть не установлен — тогда через веб-интерфейс:

1. GitHub → **New repository** → имя, например `seo-description-generator` → **Public** → без README (он уже есть локально).
2. Локально:

```bash
cd seo-generator
git remote add origin git@github.com:<YOUR_USER>/<REPO>.git
git push -u origin main
```

HTTPS:

```bash
git remote add origin https://github.com/<YOUR_USER>/<REPO>.git
git push -u origin main
```

Репозиторий уже содержит историю с первым коммитом на ветке `main`.

Быстрый push с PAT только в текущей сессии PowerShell (не сохраняйте токен в файлах):

```powershell
cd C:\AI_Crypto_Project\seo-generator
$env:GH_TOKEN = '<новый PAT с правами repo>'
.\scripts\publish-github.ps1
```

Для **GitHub MCP в Cursor**: после отзыва старого токена создайте новый PAT и задайте **переменную пользователя Windows** `GITHUB_PERSONAL_ACCESS_TOKEN` (или перед запуском Cursor в PowerShell: `$env:GITHUB_PERSONAL_ACCESS_TOKEN='...'`), затем **перезапустите Cursor**. В `mcp.json` секретов быть не должно — Docker пробрасывает переменную с хоста (`docker run ... -e GITHUB_PERSONAL_ACCESS_TOKEN`).
