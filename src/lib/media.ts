import type { RoutineMediaType } from '../types/domain';

export const MAX_CUSTOM_LOTTIE_BYTES = 300 * 1024; // 300 KB

export interface LottieValidationResult {
  ok: true;
  data: Record<string, unknown>;
  sizeBytes: number;
}

export interface LottieValidationFailure {
  ok: false;
  error: string;
}

export function validateCustomLottieText(
  rawText: string,
  sizeBytes: number,
): LottieValidationResult | LottieValidationFailure {
  if (sizeBytes > MAX_CUSTOM_LOTTIE_BYTES) {
    const kb = Math.round(sizeBytes / 1024);
    return {
      ok: false,
      error: `Файл слишком большой (${kb} КБ). Максимальный размер — 300 КБ.`,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'Файл не является корректным JSON.',
    };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'Корневой элемент JSON должен быть объектом Lottie.',
    };
  }

  const obj = parsed as Record<string, unknown>;
  const hasLayers = Array.isArray(obj.layers);
  const hasDims =
    typeof obj.w === 'number' &&
    typeof obj.h === 'number' &&
    typeof obj.fr === 'number';
  const hasRange = typeof obj.ip === 'number' && typeof obj.op === 'number';

  if (!hasLayers || !hasDims || !hasRange) {
    return {
      ok: false,
      error:
        'JSON не похож на Lottie-анимацию (требуются поля layers, w, h, fr, ip, op).',
    };
  }

  return {
    ok: true,
    data: obj,
    sizeBytes,
  };
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export type ResolvedVideoSource =
  | { kind: 'embed'; embedUrl: string; provider: 'YouTube' | 'Vimeo' }
  | { kind: 'direct'; src: string }
  | { kind: 'invalid' };

/**
 * Safely classifies a user-provided video URL into either a privacy-enhanced embed
 * (YouTube / Vimeo) or a direct HTML5 video stream. Rejects non-http(s) protocols.
 */
export function resolveVideoSource(rawUrl: string | null | undefined): ResolvedVideoSource {
  if (!rawUrl || !isSafeHttpUrl(rawUrl)) {
    return { kind: 'invalid' };
  }

  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.toLowerCase().replace(/^www\./, '');

    // YouTube watch / shorts / youtu.be / embed
    if (host === 'youtu.be') {
      const id = url.pathname.replace(/^\/+/, '').split('/')[0];
      if (id && /^[A-Za-z0-9_-]{6,20}$/.test(id)) {
        return {
          kind: 'embed',
          provider: 'YouTube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
        };
      }
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      let id = url.searchParams.get('v');
      if (!id && url.pathname.startsWith('/shorts/')) {
        id = url.pathname.split('/')[2] ?? null;
      } else if (!id && url.pathname.startsWith('/embed/')) {
        id = url.pathname.split('/')[2] ?? null;
      }
      if (id && /^[A-Za-z0-9_-]{6,20}$/.test(id)) {
        return {
          kind: 'embed',
          provider: 'YouTube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
        };
      }
    }

    // Vimeo
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const match = url.pathname.match(/\/(?:video\/)?(\d{5,15})/);
      if (match?.[1]) {
        return {
          kind: 'embed',
          provider: 'Vimeo',
          embedUrl: `https://player.vimeo.com/video/${match[1]}?dnt=1`,
        };
      }
    }

    return { kind: 'direct', src: url.toString() };
  } catch {
    return { kind: 'invalid' };
  }
}

export const MEDIA_TYPE_LABELS_RU: Record<RoutineMediaType, string> = {
  lottie: 'Lottie',
  custom_lottie: 'Свой JSON',
  gif_url: 'GIF / Фото',
  video_url: 'Видео',
};
