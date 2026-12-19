# Cobalt CRM — Multi-Tenant Detailing Studio Platform

Full-stack CRM-система для детейлинг-студий и автосервисов в стиле dark liquid glass (Royal / Electric Blue). Спроектирована как мультитенантная SaaS-платформа с изоляцией данных по студиям (`studioId`), JWT-авторизацией с ротацией Refresh-токенов, аудитом действий и мобильной адаптивностью.

## Стек технологий

| Слой | Технологии |
|---|---|
| **Frontend (`apps/web`)** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Motion, Lucide Icons, Sonner |
| **Backend (`apps/api`)** | NestJS 11, TypeScript, Prisma ORM, Helmet, Throttler, Class Validator, bcrypt |
| **Database** | PostgreSQL 16 (схема с мультитенантной изоляцией `studioId`, индексами и `AuditLog`) |
| **Deploy** | Frontend → Cloudflare Pages (`output: 'export'`), API + DB → Docker / Railway / Render / VPS |

## Архитектура

```text
├── apps/
│   ├── web/            # Next.js (UI, темы dark/light, мобильная адаптивность, API + Demo клиент)
│   └── api/            # NestJS REST API (Auth, Studios, Orders, Services, Blocks, Analytics, Health)
│       └── prisma/     # schema.prisma + seed.ts
├── docker-compose.yml  # PostgreSQL 16 + NestJS API
├── SECURITY_AUDIT.md   # Полный отчёт по безопасности / пентесту и исправленным уязвимостям
└── .env.example        # Шаблон переменных окружения
```

## Возможности CRM

- **Обзор студии** — KPI выручки, воронка, доходимость в выдачу, график динамики (6Д / 30Д), кольцо выполнения плана месяца.
- **Заказы** — 2 режима (мобильные карточки / таблица + горизонтально свайпаемый Канбан), фильтры по статусам и мастерам, карточка заказа (bottom-sheet на телефоне), экспорт в CSV (защищённый от formula injection).
- **Клиенты** — автоматическая агрегация по телефону, история визитов, автомобили, LTV, избранные VIP-клиенты, переход в WhatsApp в 1 клик.
- **График и боксы** — календарь месяца (компактные dot-индикаторы на мобильных и карточки заказов на ПК), блокировка слотов/боксов.
- **Финансы и касса** — раздельный учёт оплат (*Оплачено / Предоплата / Не оплачено*), диаграмма выручки по услугам.
- **Прайс-лист и настройки** — CRUD услуг, параметры студии, переключение тёмной и светлой тем, быстрый поиск `Ctrl+K`.

## Быстрый старт (локально)

```bash
# 1. Установка зависимостей
pnpm install

# 2. Переменные окружения
cp .env.example .env

# 3. Сгенерировать ДВА РАЗНЫХ случайных секрета (минимум 32 символа каждый)
#    и вписать их в .env как JWT_ACCESS_SECRET и JWT_REFRESH_SECRET.
#    Также замените POSTGRES_PASSWORD и DATABASE_URL на свой пароль БД.
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"

# 4. Запуск PostgreSQL через Docker (порт 5432 доступен только с localhost)
docker compose up -d postgres

# 5. Генерация Prisma-клиента, миграция и сид демо-аккаунта
pnpm run db:generate
pnpm run db:migrate
pnpm run db:seed

# 6. Запуск API (порт 4000) и Web (порт 3000)
pnpm run dev:api
pnpm run dev:web
```

### Тестовый аккаунт (только локальная разработка / демо)
- **Логин:** `Admin`
- **Пароль:** `12345678`

> **Важно:** API отказывается стартовать с короткими/одинаковыми JWT-секретами, а в `NODE_ENV=production` — с placeholder-секретами из `.env.example`, дефолтным паролем БД и `localhost` в `CORS_ORIGIN`. В production `seed.ts` требует сильный `SEED_ADMIN_PASSWORD` (12+ символов, не из списка распространённых, не содержит логин).

## Деплой

### 1. Frontend (Next.js) → Cloudflare Pages
```bash
pnpm run build:web
npx wrangler pages deploy apps/web/out --project-name=cobalt-crm --branch=main
```
- Если `NEXT_PUBLIC_API_URL` не задан **и** явно выставлено `NEXT_PUBLIC_ENABLE_DEMO_MODE=true`, фронтенд работает в интерактивном **Demo Mode** (локальные фейковые данные в `localStorage`, без серверной авторизации).
- Для боевого фронтенда задайте `NEXT_PUBLIC_API_URL=https://api.your-domain.com/api` и `NEXT_PUBLIC_ENABLE_DEMO_MODE=false`.
- Во время `pnpm run build:web` пост-скрипт `scripts/generate-headers.mjs` генерирует `out/_headers` со строгой CSP: SHA-256 хэши inline-скриптов (без `'unsafe-inline'`) и `connect-src` только на точный origin API из `NEXT_PUBLIC_API_URL`.

### 2. Backend (NestJS) + PostgreSQL
Используйте `apps/api/Dockerfile` и `docker-compose.yml` для развёртывания на Railway, Render, Fly.io или любом VPS.
- `docker compose up` **не запустится без** явных `POSTGRES_PASSWORD`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGIN` в `.env` — небезопасных дефолтов больше нет.
- PostgreSQL и API опубликованы только на `127.0.0.1`; наружу отдавайте API через reverse proxy с TLS (Nginx/Cloudflare).
- Если API стоит за доверенным прокси, выставьте `TRUST_PROXY=1`, чтобы корректно работали rate limit и IP в аудите. При прямом доступе к API оставляйте `TRUST_PROXY=false`, иначе клиент сможет подменить `X-Forwarded-For`.
- `prisma migrate deploy` в контейнере применяет миграции из `apps/api/prisma/migrations`.
