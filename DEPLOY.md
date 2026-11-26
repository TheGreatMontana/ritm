# Развёртывание «Ритм» PWA с бюджетом 0$

Приложение работает полностью на бесплатных тарифах:
- **Supabase Free Tier**: PostgreSQL + RLS + Email/Password Auth + Edge Functions
- **Google AI Studio (Gemini API Free Tier)**: основная модель `gemini-3.8-flash` с автоматическими повторами при 429/502/503 и резервным fallback на `gemini-3.6-flash` → `gemini-3.5-flash-lite`
- **Cloudflare Pages Free Tier** (или Vercel): статический хостинг PWA с HTTPS

---

## Шаг 1. Настройка Supabase

1. Создайте бесплатный проект на [supabase.com](https://supabase.com).
2. Откройте **SQL Editor** и выполните содержимое файла `supabase/migrations/0001_initial_schema.sql`.
   - Создадутся таблицы `routines`, `routine_completions`, `daily_logs`, `meal_logs`, `break_sessions`, `ai_reviews`.
   - На всех таблицах включён **Row Level Security (RLS)** — данные видит и изменяет только авторизованный владелец (`auth.uid() = user_id`).
3. Создайте своего единственного пользователя:
   - Перейдите в **Authentication → Users → Add user → Create new user** (укажите ваш email и надёжный пароль).
   - Для строгого режима одного пользователя отключите публичную регистрацию: **Authentication → Sign In / Providers → Email → Allow new users to sign up = OFF**.
4. Возьмите ключи в **Project Settings → API**:
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public key` → `VITE_SUPABASE_ANON_KEY`

---

## Шаг 2. Ключ Gemini и деплой Edge Function `gemini-review`

1. Получите бесплатный API-ключ в [Google AI Studio](https://aistudio.google.com/apikey).
2. Установите Supabase CLI (однократно) и привяжите проект:
   ```bash
   npx supabase login
   npx supabase link --project-ref <YOUR_PROJECT_REF>
   ```
3. Сохраните ключ Gemini в секретах Supabase (ключ **никогда** не попадёт в браузер):
   ```bash
   npx supabase secrets set GEMINI_API_KEY="ваш_ключ_из_ai_studio"
   # Опционально: ограничьте CORS вашим доменом Cloudflare Pages после деплоя
   npx supabase secrets set ALLOWED_ORIGIN="https://ritm-pwa.pages.dev"
   ```
4. Разверните функцию `gemini-review`:
   ```bash
   npx supabase functions deploy gemini-review
   ```

---

## Шаг 3. Локальный запуск (Windows)

```bash
cp .env.example .env
# Впишите VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY в .env
npm install
npm run dev
```

Проверка production-сборки:
```bash
npm run build
npm run preview
```

---

## Шаг 4. Деплой на Cloudflare Pages (0$)

### Вариант A: Через Git (рекомендуется)
1. Запушьте репозиторий на GitHub (приватный репозиторий полностью бесплатен).
2. В панели [Cloudflare Dashboard](https://dash.cloudflare.com) откройте **Workers & Pages → Create → Pages → Connect to Git**.
3. Настройки сборки:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Node version** (переменная `NODE_VERSION`): `22` (или `24`)
4. В разделе **Environment variables** добавьте:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Нажмите **Save and Deploy**. Файл `public/_redirects` уже настроен для корректного SPA-роутинга.

### Вариант B: Прямой деплой из терминала (Wrangler)
```bash
npm run build
npx wrangler pages deploy dist --project-name ritm-pwa
```

---

## Шаг 5. Установка как нативное PWA-приложение

- **iPhone (Safari)**:
  1. Откройте ваш URL `https://...pages.dev` в **Safari**.
  2. Нажмите кнопку **«Поделиться»** → **«На экран Домой»**.
  3. Приложение откроется в полноэкранном режиме (`standalone`) с учётом safe-area и нижней панелью навигации.
- **Windows (Edge / Chrome)**:
  1. Откройте URL в Edge или Chrome.
  2. Нажмите значок установки в адресной строке (**«Установить Ритм»**).
  3. На вкладке **«Сегодня»** нажмите **«Уведомления»** в карточке таймера — системные уведомления Windows будут напоминать о перерывах даже в свёрнутом окне.
