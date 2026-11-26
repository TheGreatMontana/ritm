import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  FunctionsFetchError,
  FunctionsHttpError,
  FunctionsRelayError,
} from '@supabase/supabase-js';
import { Card } from '../ui/Card';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { buildWeeklySummaryMarkdown } from '../../lib/summary';
import { exportDailyCsv, exportFullJson } from '../../lib/export';
import { supabase } from '../../lib/supabase';

async function extractEdgeFunctionErrorMessage(
  error: unknown,
  response?: Response,
): Promise<string> {
  const errResponse =
    response ??
    (error instanceof FunctionsHttpError || error instanceof FunctionsRelayError
      ? (error.context as Response | undefined)
      : undefined);

  if (errResponse instanceof Response) {
    try {
      const rawText = await errResponse.clone().text();
      if (rawText.trim()) {
        try {
          const parsed = JSON.parse(rawText) as {
            error?: unknown;
            message?: unknown;
          };
          if (typeof parsed.error === 'string' && parsed.error.trim()) {
            return parsed.error.trim();
          }
          if (typeof parsed.message === 'string' && parsed.message.trim()) {
            return parsed.message.trim();
          }
        } catch {
          if (!rawText.trimStart().startsWith('<')) {
            return rawText.trim();
          }
        }
      }
    } catch {
      // fall through to typed error handling
    }
  }

  if (error instanceof FunctionsRelayError) {
    return 'Не удалось связаться с Edge Function gemini-review в Supabase. Проверьте, развёрнута ли функция.';
  }

  if (error instanceof FunctionsFetchError) {
    return 'Сетевая ошибка при обращении к серверу. Проверьте подключение к интернету и попробуйте снова.';
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return 'Не удалось получить AI-разбор недели. Попробуйте повторить чуть позже.';
}

/**
 * Minimal, XSS-safe Markdown block renderer for Gemini review responses.
 */
function SafeReviewMarkdown({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);

  return (
    <div className="space-y-2 text-sm leading-relaxed text-[#1C1C1A]">
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) return <div key={index} className="h-1" />;

        if (line.startsWith('### ') || line.startsWith('## ') || line.startsWith('# ')) {
          const text = line.replace(/^#{1,3}\s+/, '').replace(/\*\*/g, '');
          return (
            <h4 key={index} className="pt-1 text-sm font-semibold text-[#1C1C1A]">
              {text}
            </h4>
          );
        }

        if (line.startsWith('- ') || line.startsWith('* ') || /^\d+\.\s/.test(line)) {
          const clean = line.replace(/^([-*]|\d+\.)\s+/, '');
          const segments = clean.split(/(\*\*[^*]+\*\*)/g);
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#3B6E5C]" />
              <p className="flex-1">
                {segments.map((seg, i) =>
                  seg.startsWith('**') && seg.endsWith('**') ? (
                    <strong key={i} className="font-semibold text-[#1C1C1A]">
                      {seg.slice(2, -2)}
                    </strong>
                  ) : (
                    <span key={i}>{seg}</span>
                  ),
                )}
              </p>
            </div>
          );
        }

        const segments = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={index}>
            {segments.map((seg, i) =>
              seg.startsWith('**') && seg.endsWith('**') ? (
                <strong key={i} className="font-semibold text-[#1C1C1A]">
                  {seg.slice(2, -2)}
                </strong>
              ) : (
                <span key={i}>{seg}</span>
              ),
            )}
          </p>
        );
      })}
    </div>
  );
}

export function GeminiReviewCard() {
  const data = useAppData();
  const { mode } = useAuth();

  const [copied, setCopied] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [latestReviewText, setLatestReviewText] = useState<string | null>(
    () => data.aiReviews[0]?.review_markdown ?? null,
  );
  const [latestModel, setLatestModel] = useState<string | null>(
    () => data.aiReviews[0]?.model_name ?? null,
  );

  const summary = useMemo(
    () =>
      buildWeeklySummaryMarkdown({
        routines: data.routines,
        completions: data.completions,
        dailyLogs: data.dailyLogs,
        mealLogs: data.mealLogs,
        breakSessions: data.breakSessions,
      }),
    [data.routines, data.completions, data.dailyLogs, data.mealLogs, data.breakSessions],
  );

  const handleCopyForGemini = async () => {
    try {
      await navigator.clipboard.writeText(summary.clipboardPromptMarkdown);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = summary.clipboardPromptMarkdown;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleRunEdgeReview = async () => {
    setAiError(null);
    if (mode !== 'supabase' || !supabase) {
      setAiError(
        'Автоматический AI-разбор работает при подключённом Supabase и развёрнутой Edge Function gemini-review. В локальном демо-режиме используйте кнопку «Скопировать сводку за 7 дней для Gemini».',
      );
      return;
    }

    setAiLoading(true);
    try {
      const {
        data: fnData,
        error,
        response,
      } = await supabase.functions.invoke<{
        review?: string;
        model?: string;
        fallbackUsed?: boolean;
        error?: string;
      }>('gemini-review', {
        body: {
          periodStart: summary.periodStart,
          periodEnd: summary.periodEnd,
          summaryMarkdown: summary.markdown,
        },
      });

      if (error) {
        const readableMessage = await extractEdgeFunctionErrorMessage(
          error,
          response,
        );
        throw new Error(readableMessage);
      }
      if (!fnData?.review) {
        throw new Error(fnData?.error ?? 'Пустой ответ от функции gemini-review');
      }

      const usedModel = fnData.model ?? 'gemini-3.8-flash';
      setLatestReviewText(fnData.review);
      setLatestModel(usedModel);
      await data.saveAiReview({
        period_start: summary.periodStart,
        period_end: summary.periodEnd,
        summary_markdown: summary.markdown,
        review_markdown: fnData.review,
        model_name: usedModel,
      });
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Не удалось получить разбор от Edge Function.',
      );
    } finally {
      setAiLoading(false);
    }
  };

  const displayedReview = latestReviewText ?? data.aiReviews[0]?.review_markdown ?? null;
  const displayedModel = latestModel ?? data.aiReviews[0]?.model_name ?? null;

  return (
    <div className="space-y-5">
      {/* Gemini integration card */}
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#1C1C1A]">
              Анализ недели с Gemini
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#6B6B66]">
              Передаётся только обезличенная сводка ({summary.periodStart} — {summary.periodEnd})
              для поиска паттернов сна, перерывов и стресса — без медицинских диагнозов.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void handleCopyForGemini()}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-4 py-2.5 text-xs font-medium text-[#1C1C1A] transition-colors hover:border-[#D7D7D0] hover:bg-[#F1F1EE]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#3B6E5C]" />
                <span>Скопировано для Gemini</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-[#6B6B66]" />
                <span>Скопировать сводку за 7 дней для Gemini</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleRunEdgeReview()}
            disabled={aiLoading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#3B6E5C] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#2F594A] disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            <span>{aiLoading ? 'Анализируем неделю…' : 'AI-разбор недели'}</span>
          </button>
        </div>

        {aiError && (
          <div className="mt-4 rounded-xl border border-[#E8DEC8] bg-[#FDF6E9] px-3.5 py-2.5 text-xs leading-relaxed text-[#7E5414]">
            {aiError}
          </div>
        )}

        {displayedReview && (
          <div className="mt-4 rounded-xl border border-[#C9DDD4] bg-[#EEF4F1]/55 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#C9DDD4]/70 pb-2 text-[11px] font-medium text-[#2F594A]">
              <span>AI-разбор недели · только наблюдения по режиму</span>
              {displayedModel && (
                <span className="font-mono text-[10px] opacity-80">
                  {displayedModel}
                </span>
              )}
            </div>
            <SafeReviewMarkdown content={displayedReview} />
          </div>
        )}

        {/* Expandable preview of exact anonymized Markdown */}
        <div className="mt-4 border-t border-[#F1F1EE] pt-3">
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6B66] hover:text-[#1C1C1A]"
          >
            {showPreview ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
            <span>
              {showPreview
                ? 'Скрыть предпросмотр обезличенной сводки'
                : 'Посмотреть, что попадёт в Markdown-сводку'}
            </span>
          </button>

          {showPreview && (
            <pre className="mt-3 max-h-72 overflow-auto rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] p-3.5 font-mono text-[11px] leading-relaxed text-[#4C4C47]">
              {summary.markdown}
            </pre>
          )}
        </div>
      </Card>

      {/* Full database export */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-[#1C1C1A]">
              Экспорт личных данных
            </h3>
            <p className="mt-0.5 text-xs text-[#6B6B66]">
              Полная резервная копия базы в JSON или сводная таблица CSV для Excel
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                exportFullJson({
                  routines: data.routines,
                  completions: data.completions,
                  dailyLogs: data.dailyLogs,
                  mealLogs: data.mealLogs,
                  mealPresets: data.mealPresets,
                  breakSessions: data.breakSessions,
                  aiReviews: data.aiReviews,
                  userGoals: data.userGoals,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-3.5 py-2 text-xs font-medium text-[#1C1C1A] transition-colors hover:bg-[#F1F1EE]"
            >
              <Download className="h-3.5 w-3.5 text-[#3B6E5C]" />
              <span>Экспорт JSON</span>
            </button>

            <button
              type="button"
              onClick={() =>
                exportDailyCsv({
                  routines: data.routines,
                  completions: data.completions,
                  dailyLogs: data.dailyLogs,
                  mealLogs: data.mealLogs,
                  mealPresets: data.mealPresets,
                  breakSessions: data.breakSessions,
                  aiReviews: data.aiReviews,
                  userGoals: data.userGoals,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-3.5 py-2 text-xs font-medium text-[#1C1C1A] transition-colors hover:bg-[#F1F1EE]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#3B6E5C]" />
              <span>Экспорт CSV</span>
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
