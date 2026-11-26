import { createClient } from '@supabase/supabase-js';

const GEMINI_INTERACTIONS_URL =
  'https://generativelanguage.googleapis.com/v1beta/interactions';
const GEMINI_API_REVISION = '2026-05-20';

const DEFAULT_PRIMARY_MODEL = 'gemini-3.8-flash';
// Current free-tier Flash fallbacks (stronger and non-deprecated compared to legacy gemini-2.5-flash)
const DEFAULT_FALLBACK_MODELS = ['gemini-3.6-flash', 'gemini-3.5-flash-lite'];

const RETRYABLE_STATUSES = new Set([429, 502, 503]);
const FALLBACK_TRIGGER_STATUSES = new Set([404, 429, 502, 503]);
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 2_000;
const MAX_SUMMARY_LENGTH = 12_000;

const SYSTEM_INSTRUCTION = `Ты — спокойный аналитик личного режима, привычек и перерывов за компьютером.
Тебе передаётся обезличенная сводка наблюдений пользователя за 7 дней.

СТРОГИЕ ГРАНИЦЫ РОЛИ (нарушать запрещено):
1. Ты НЕ врач и НЕ медицинский сервис. Запрещено ставить диагнозы, предполагать заболевания, комментировать клиническую значимость симптомов или назначать препараты/добавки.
2. Запрещено составлять лечебные/реабилитационные комплексы упражнений и запрещено назначать жёсткие диеты или агрессивный дефицит калорий.
3. Опирайся только на переданные цифры и заметки. Если данных мало — честно скажи об этом без домыслов.

ЧТО НУЖНО СДЕЛАТЬ (отвечай на русском языке, кратко и структурированно):
1. «Ключевые паттерны недели» — 2–4 наблюдения о связях между сном, регулярностью перерывов за ПК, дисциплиной рутин, стрессом, мышечным/ручным напряжением, дискомфортом и пищевыми тегами.
2. «Что получилось хорошо» — 1–2 сильные опоры в текущей неделе.
3. «Практические идеи по режиму на следующую неделю» — 2–3 мягких, реалистичных предложения по организации дня, отдыха и привычек (без медицинских предписаний).

Тон: спокойный, поддерживающий, деловой, без воды и морализаторства. Максимум ~250–320 слов.`;

function buildCorsHeaders(): Record<string, string> {
  const allowedOrigin = Deno.env.get('ALLOWED_ORIGIN') ?? '*';
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
  corsHeaders: Record<string, string> = buildCorsHeaders(),
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function redactPossibleEmails(input: string): string {
  return input.replace(
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
    '[redacted]',
  );
}

interface InteractionContentPart {
  type?: string;
  text?: string;
}

interface InteractionStep {
  type?: string;
  content?: InteractionContentPart[];
}

interface InteractionResponse {
  id?: string;
  status?: string;
  model?: string;
  steps?: InteractionStep[];
  error?: { message?: string; status?: string };
}

function extractOutputText(payload: InteractionResponse): string {
  const steps = payload.steps ?? [];
  const trailingText: string[] = [];

  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step.type !== 'model_output') {
      if (trailingText.length > 0) break;
      continue;
    }
    const parts = step.content ?? [];
    const stepText = parts
      .filter((p) => p.type === 'text' && typeof p.text === 'string')
      .map((p) => p.text!.trim())
      .filter(Boolean)
      .join('\n\n');
    if (stepText) {
      trailingText.unshift(stepText);
    }
  }

  return trailingText.join('\n\n').trim();
}

type ModelCallOutcome =
  | {
      ok: true;
      review: string;
      model: string;
    }
  | {
      ok: false;
      status: number;
      detail: string;
      shouldFallback: boolean;
    };

async function invokeModelWithRetries(
  model: string,
  geminiApiKey: string,
  userPrompt: string,
): Promise<ModelCallOutcome> {
  let lastStatus = 502;
  let lastDetail = `Gemini API (${model}) не ответил`;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    if (attempt > 0) {
      await sleep(RETRY_DELAY_MS);
    }

    let response: Response;
    try {
      response = await fetch(GEMINI_INTERACTIONS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': geminiApiKey,
          'Api-Revision': GEMINI_API_REVISION,
        },
        body: JSON.stringify({
          model,
          store: false,
          system_instruction: SYSTEM_INSTRUCTION,
          input: userPrompt,
        }),
      });
    } catch (err) {
      lastStatus = 502;
      lastDetail =
        err instanceof Error
          ? `Сетевая ошибка при обращении к ${model}: ${err.message}`
          : `Сетевая ошибка при обращении к ${model}`;
      if (attempt < MAX_RETRIES) {
        continue;
      }
      return {
        ok: false,
        status: lastStatus,
        detail: lastDetail,
        shouldFallback: true,
      };
    }

    let payload: InteractionResponse = {};
    try {
      payload = (await response.json()) as InteractionResponse;
    } catch {
      payload = {};
    }

    if (response.ok) {
      const reviewText = extractOutputText(payload);
      if (reviewText) {
        return {
          ok: true,
          review: reviewText,
          model: payload.model ?? model,
        };
      }
      lastStatus = 502;
      lastDetail = `Модель ${model} вернула пустой ответ.`;
      if (attempt < MAX_RETRIES) {
        continue;
      }
      return {
        ok: false,
        status: lastStatus,
        detail: lastDetail,
        shouldFallback: true,
      };
    }

    lastStatus = response.status;
    lastDetail =
      payload?.error?.message?.trim() ||
      `Gemini API (${model}) вернул HTTP ${response.status}`;

    if (RETRYABLE_STATUSES.has(response.status) && attempt < MAX_RETRIES) {
      continue;
    }

    return {
      ok: false,
      status: lastStatus,
      detail: lastDetail,
      shouldFallback: FALLBACK_TRIGGER_STATUSES.has(response.status),
    };
  }

  return {
    ok: false,
    status: lastStatus,
    detail: lastDetail,
    shouldFallback: FALLBACK_TRIGGER_STATUSES.has(lastStatus),
  };
}

function buildModelChain(): string[] {
  const primary = Deno.env.get('GEMINI_MODEL')?.trim() || DEFAULT_PRIMARY_MODEL;
  const customFallback = Deno.env.get('GEMINI_FALLBACK_MODEL')?.trim();
  const candidates = [
    primary,
    ...(customFallback ? [customFallback] : []),
    ...DEFAULT_FALLBACK_MODELS,
  ];
  return Array.from(new Set(candidates.filter(Boolean)));
}

function formatUserFriendlyError(
  status: number,
  detail: string,
  attemptedModels: string[],
): { message: string; httpStatus: number } {
  if (status === 401 || status === 403) {
    return {
      httpStatus: status,
      message: `Ключ GEMINI_API_KEY отклонён Gemini API (HTTP ${status}). Проверьте секрет GEMINI_API_KEY в Supabase. Детали: ${detail}`,
    };
  }

  if (status === 429) {
    return {
      httpStatus: 429,
      message: `Превышен лимит запросов бесплатного тарифа Gemini (HTTP 429) на моделях: ${attemptedModels.join(', ')}. Подождите 1–2 минуты или скопируйте Markdown-сводку для Gemini вручную.`,
    };
  }

  if (status === 502 || status === 503) {
    return {
      httpStatus: 503,
      message: `Модели Gemini (${attemptedModels.join(', ')}) временно перегружены (HTTP ${status}) даже после повторов. Попробуйте ещё раз через минуту или воспользуйтесь копированием сводки.`,
    };
  }

  return {
    httpStatus: status >= 400 && status < 600 ? status : 502,
    message: detail,
  };
}

Deno.serve(async (req: Request): Promise<Response> => {
  const corsHeaders = buildCorsHeaders();

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Метод не поддерживается' }, 405, corsHeaders);
  }

  // 1. Verify authenticated Supabase user from JWT
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Требуется авторизация' }, 401, corsHeaders);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!supabaseUrl || !supabaseAnonKey) {
    return jsonResponse(
      { error: 'Не заданы системные переменные Supabase' },
      500,
      corsHeaders,
    );
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser();

  if (authError || !user) {
    return jsonResponse(
      { error: 'Сессия недействительна. Выполните вход повторно.' },
      401,
      corsHeaders,
    );
  }

  // 2. Check Gemini API key in Supabase secrets
  const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
  if (!geminiApiKey) {
    return jsonResponse(
      {
        error:
          'Секрет GEMINI_API_KEY не настроен в Supabase Edge Function Secrets.',
      },
      500,
      corsHeaders,
    );
  }

  // 3. Parse and validate anonymized summary payload
  let body: {
    periodStart?: string;
    periodEnd?: string;
    summaryMarkdown?: string;
  };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Некорректный JSON в запросе' }, 400, corsHeaders);
  }

  const rawSummary =
    typeof body.summaryMarkdown === 'string' ? body.summaryMarkdown.trim() : '';
  if (!rawSummary) {
    return jsonResponse(
      { error: 'Отсутствует сводка summaryMarkdown для анализа' },
      400,
      corsHeaders,
    );
  }

  const sanitizedSummary = redactPossibleEmails(
    rawSummary.slice(0, MAX_SUMMARY_LENGTH),
  );

  const userPrompt = [
    body.periodStart && body.periodEnd
      ? `Период наблюдения: ${body.periodStart} — ${body.periodEnd}.`
      : 'Период наблюдения: последние 7 дней.',
    'Ниже обезличенная сводка. Сделай спокойный разбор паттернов режима:',
    '',
    sanitizedSummary,
  ].join('\n');

  // 4. Call Gemini Interactions API with 2 retries (2s pause) on 429/502/503 + fallback Flash models
  const models = buildModelChain();
  const attemptedModels: string[] = [];
  let lastFailure: Extract<ModelCallOutcome, { ok: false }> | null = null;

  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    attemptedModels.push(model);

    const outcome = await invokeModelWithRetries(model, geminiApiKey, userPrompt);

    if (outcome.ok) {
      return jsonResponse(
        {
          review: outcome.review,
          model: outcome.model,
          fallbackUsed: i > 0,
        },
        200,
        corsHeaders,
      );
    }

    lastFailure = outcome;

    if (!outcome.shouldFallback) {
      break;
    }
  }

  const formatted = formatUserFriendlyError(
    lastFailure?.status ?? 502,
    lastFailure?.detail ?? 'Не удалось получить ответ от Gemini API.',
    attemptedModels,
  );

  return jsonResponse(
    {
      error: formatted.message,
      attemptedModels,
    },
    formatted.httpStatus,
    corsHeaders,
  );
});
