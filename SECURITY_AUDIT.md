# Отчёт по аудиту безопасности (Pentest & Hardening Report)

**Проект:** Cobalt CRM (`C:\Users\ilyas\Desktop\CRM`) + сравнение с предыдущей версией (`crm/` на Google Sheets)  
**Дата аудита:** 19 декабря 2026 г.  
**Метод:** White-box анализ исходного кода (OWASP Top 10 / CWE), статический скан анти-паттернов, аудит зависимостей (`pnpm audit --prod`), проверка HTTP-заголовков и механизмов аутентификации.

---

## 1. Сводка результатов

| № | Уязвимость / CWE | Где найдено | Критичность | Статус в новой CRM |
|---|---|---|---|---|
| 1 | **Секретный ключ в URL query string** (CWE-598) | Старый `crm/src/lib/sheets-crm-api.ts` (`?secret=...`) и `_middleware.js` (`?key=...`) | **High** | **Исправлено** (POST body + `Authorization: Bearer` + `HttpOnly` cookie) |
| 2 | **Хранение секретов / токенов в `localStorage`** (CWE-922) | Старый `crm/src/lib/sheets-crm-api.ts` (`CONN_STORAGE_KEY`) | **High** | **Исправлено** (access JWT только в памяти JS, refresh token в `HttpOnly; Secure` cookie) |
| 3 | **4 уязвимости в зависимости `postcss <= 8.5.22`** (path traversal / arbitrary file read / XSS) | `apps/web > next > postcss` (`pnpm audit --prod`) | **High** (2 High, 2 Moderate) | **Исправлено** (`overrides: postcss >= 8.5.23`, повторный аудит: **0 уязвимостей**) |
| 4 | **Слабый захардкоженный PIN по умолчанию `'4444'` и статический salt** (CWE-798, CWE-321) | Старый `crm/deploy-locked/functions/_middleware.js` | **High** | **Исправлено** в API (bcrypt cost 12, криптостойкий `randomBytes(48)` refresh-токен, SHA-256 хэш в PostgreSQL) |
| 5 | **Отсутствие полноценного rate limiting / защиты от брутфорса** (CWE-307) | Старый `_middleware.js` (`setTimeout(900)` в stateless Worker) | **High** | **Исправлено** (`@nestjs/throttler` + блокировка аккаунта на 15 мин после 5 неудачных попыток) |
| 6 | **Timing attack при сравнении секретов / перебор логинов** (CWE-208) | Старый `_middleware.js` (`pin === code`) | **Medium** | **Исправлено** (`bcrypt.compare` + фиктивный `DUMMY_HASH` для несуществующих пользователей) |
| 7 | **CSV Formula Injection** (CWE-1236) | Старый `crm/src/lib/utils.ts` (`exportOrdersToCsv`) | **Medium** | **Исправлено** (`escapeCsvCell` экранирует `= + - @ \t \r`) |
| 8 | **Отсутствие CSP и HSTS заголовков** (CWE-693) | Старый `_middleware.js` и `crm/index.html` | **Medium** | **Исправлено** (`helmet` в NestJS + `apps/web/public/_headers` для Cloudflare) |
| 9 | **Слабый демо-пароль `Admin / 12345678`** (CWE-521) | Запрос для презентационного стенда (`seed.ts`, demo login) | **Medium (Demo only)** | **Ограничено:** `seed.ts` блокирует этот пароль в `NODE_ENV=production`; в боевом контуре обязателен сильный пароль (10+ символов) |
| 10 | **Небезопасные/безразмерные параметры в `wa.me` ссылках** | Старый `crm/src/lib/utils.ts` (`buildWhatsappUrl`) | **Low** | **Исправлено** (фильтрация цифр до 15 знаков + лимит длины текста 600 символов) |

---

## 2. Детализация ключевых находок и исправлений

### [HIGH] 1. Передача секретов через URL (`?secret=...`)
- **Риск:** URL попадает в историю браузера, заголовки `Referer`, логи прокси/Cloudflare и аналитики.
- **Было:** `crm/src/lib/sheets-crm-api.ts:98,106` передавал `secret` прямо в GET-запросе.
- **Стало:** В `apps/api` вход идёт через `POST /api/auth/login`, короткоживущий access JWT передаётся только в заголовке `Authorization: Bearer`, а refresh-токен — в `HttpOnly` cookie с путём `/api/auth`.

### [HIGH] 2. Хранение ключей доступа в `localStorage`
- **Риск:** Любой успешный XSS получает полный доступ к ключу/сессии.
- **Было:** `localStorage.setItem('detailing_crm_connection_v1', ...)`.
- **Стало:** Access JWT хранится исключительно в оперативной памяти (`inMemoryAccessToken` в `apps/web/src/lib/api-client.ts`). При перезагрузке страницы сессия бесшовно продлевается через `HttpOnly` refresh cookie с ротацией и детекцией повторного использования (reuse detection → отзыв всех токенов пользователя).

### [HIGH] 3. Уязвимости зависимостей (`postcss <= 8.5.22`)
Обнаружено командой `pnpm audit --prod`:
- `GHSA-6g55-p6wh-862q` (High) — Arbitrary file read via `sourceMappingURL`
- `GHSA-r28c-9q8g-f849` (High) — Path traversal in source map auto-loading
- `GHSA-qx2v-qp2m-jg93` (Moderate) — XSS via unescaped `</style>`
- `GHSA-fxqj-rqcc-2cmp` (Moderate) — Incomplete fix for `sourceMappingURL`
- **Исправление:** В `pnpm-workspace.yaml` добавлен override `postcss: '>=8.5.23'`. Повторный запуск `pnpm audit --prod` вернул: `No known vulnerabilities found`.

### [HIGH] 4. Защита от брутфорса и захардкоженных секретов
- В `apps/api/src/auth/auth.service.ts`:
  - Пароли хэшируются через `bcrypt` (cost `12`).
  - После **5 неудачных попыток** аккаунт автоматически блокируется на **15 минут** (`lockedUntil` в PostgreSQL) с записью `AUTH_LOCKED` в таблицу `AuditLog`.
  - Refresh-токены генерируются через `crypto.randomBytes(48)`, в БД хранится только их SHA-256 хэш, реализована ротация и **reuse detection**.
  - `ThrottlerModule` ограничивает запросы (глобально 120/мин, `/auth/login` 10/мин, `/auth/change-password` 5/мин).

### [MEDIUM] 5. Мультитенантная изоляция (защита от IDOR / BOLA)
- Каждая таблица (`Order`, `Service`, `ScheduleBlock`, `AuditLog`) содержит `studioId`.
- Все эндпоинты (`OrdersController`, `ServicesController`, `BlocksController`, `StudiosController`, `AnalyticsController`) извлекают `studioId` **исключительно из проверенного JWT / БД (`@CurrentUser()`)**, а не из тела или параметров запроса.
- Перед `update` / `delete` выполняется проверка `findFirst({ where: { id, studioId: user.studioId } })`.

### [MEDIUM] 6. Валидация ввода и защита от Mass Assignment
- Глобальный `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` отклоняет любые лишние поля и несоответствующие типы.
- `AllExceptionsFilter` скрывает stack trace и внутренние ошибки Prisma (`P2002`, `P2025` маппятся в аккуратные HTTP 409 / 404).
- Все запросы к PostgreSQL выполняются через параметризованные методы Prisma ORM (защита от SQL Injection).

### [MEDIUM] 7. CSV Formula Injection (CWE-1236)
- В `apps/web/src/lib/utils.ts` функция `escapeCsvCell` добавляет префикс `'` ко всем ячейкам, начинающимся с `=`, `+`, `-`, `@`, `\t`, `\r`, предотвращая выполнение формул при открытии экспортированного CSV в Excel/Google Sheets.

### [MEDIUM] 8. Заголовки безопасности и CORS
- `apps/api/src/main.ts`: `helmet()` с CSP `default-src 'none'; frame-ancestors 'none'`, HSTS (`max-age=31536000`), отключение `x-powered-by`, строгий allowlist `CORS_ORIGIN` (без `*` с `credentials: true`).
- `apps/web/public/_headers`: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS, CSP и `X-Robots-Tag: noindex, nofollow, noai, noimageai`.

---

## 3. Рекомендации перед боевым запуском с реальными клиентами

1. **Обязательно сменить пароль `Admin / 12345678`** и задать случайные `JWT_ACCESS_SECRET` и `JWT_REFRESH_SECRET` (минимум 32 байта).
2. **Распределённый Rate Limiter:** при горизонтальном масштабировании API (несколько инстансов) подключить Redis storage для `@nestjs/throttler`.
3. **PostgreSQL Row-Level Security (RLS):** добавить политики RLS на уровне БД как второй слой защиты (defense-in-depth) поверх фильтрации по `studioId` в NestJS.
4. **CSP без `'unsafe-inline'`:** при переходе с `output: 'export'` на SSR-хостинг заменить `'unsafe-inline'` в `script-src` на криптографические nonce.
5. **Резервное копирование и мониторинг:** настроить ежедневные автоматические бэкапы PostgreSQL и оповещения по событиям `AUTH_LOCKED` в `AuditLog`.
6. **Отключить Demo Mode в продакшне:** выставить `NEXT_PUBLIC_ENABLE_DEMO_MODE=false` на боевом стенде реальных клиентов.
