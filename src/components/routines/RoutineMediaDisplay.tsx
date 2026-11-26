import { useEffect, useMemo, useRef, useState } from 'react';
import { LottieLight, type LottieHandle } from 'lottie-react';
import { ExternalLink, Film, ImageOff, Sparkles } from 'lucide-react';
import { LottieBadge } from '../ui/LottieBadge';
import { isSafeHttpUrl, resolveVideoSource } from '../../lib/media';
import type { LottieAnimationKey, RoutineMediaType } from '../../types/domain';

interface RoutineMediaDisplayProps {
  mediaType: RoutineMediaType;
  animationKey: LottieAnimationKey;
  mediaUrl: string | null;
  customLottieJson: Record<string, unknown> | null;
  title: string;
  playing?: boolean;
  variant: 'compact' | 'preview' | 'stage';
}

function CustomLottiePlayer({
  json,
  size,
  playing,
  fallbackKey,
}: {
  json: Record<string, unknown>;
  size: number;
  playing: boolean;
  fallbackKey: LottieAnimationKey;
}) {
  const lottieRef = useRef<LottieHandle>(null);
  const [failed, setFailed] = useState(false);

  const cloned = useMemo(() => {
    try {
      return structuredClone(json);
    } catch {
      return null;
    }
  }, [json]);

  useEffect(() => {
    setFailed(false);
  }, [json]);

  useEffect(() => {
    const handle = lottieRef.current;
    if (!handle) return;
    if (playing) {
      handle.play();
    } else {
      handle.pause();
    }
  }, [playing]);

  if (!cloned || failed) {
    return <LottieBadge animationKey={fallbackKey} size={size} playing={playing} />;
  }

  return (
    <LottieLight
      lottieRef={lottieRef}
      src={cloned}
      loop
      autoplay={playing}
      aria-hidden="true"
      subscriptions={{
        error: () => setFailed(true),
      }}
      style={{ width: size, height: size }}
      className="shrink-0 select-none"
    />
  );
}

export function RoutineMediaDisplay({
  mediaType,
  animationKey,
  mediaUrl,
  customLottieJson,
  title,
  playing = true,
  variant,
}: RoutineMediaDisplayProps) {
  const [mediaLoadError, setMediaLoadError] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setMediaLoadError(false);
  }, [mediaType, mediaUrl]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (playing) {
      void video.play().catch(() => {
        // Autoplay may be blocked by browser policy
      });
    } else {
      video.pause();
    }
  }, [playing]);

  const lottieSize = variant === 'compact' ? 44 : variant === 'preview' ? 88 : 156;

  // 1. Built-in Lottie
  if (mediaType === 'lottie') {
    return (
      <LottieBadge
        animationKey={animationKey}
        size={lottieSize}
        playing={playing}
      />
    );
  }

  // 2. Custom uploaded Lottie JSON
  if (mediaType === 'custom_lottie') {
    if (!customLottieJson) {
      return (
        <LottieBadge
          animationKey={animationKey}
          size={lottieSize}
          playing={playing}
        />
      );
    }
    return (
      <CustomLottiePlayer
        json={customLottieJson}
        size={lottieSize}
        playing={playing}
        fallbackKey={animationKey}
      />
    );
  }

  // 3. External GIF / Image URL
  if (mediaType === 'gif_url') {
    const safeUrl = mediaUrl && isSafeHttpUrl(mediaUrl) ? mediaUrl.trim() : null;

    if (!safeUrl || mediaLoadError) {
      if (variant === 'compact') {
        return (
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#EEF4F1] text-[#3B6E5C]">
            <ImageOff className="h-4 w-4" />
          </div>
        );
      }
      return (
        <div className="flex flex-col items-center justify-center gap-2 px-4 py-3 text-center">
          <LottieBadge animationKey={animationKey} size={64} playing={playing} />
          <p className="text-[11px] text-[#6B6B66]">
            {safeUrl
              ? 'Не удалось загрузить изображение по ссылке'
              : 'Укажите корректную https:// ссылку'}
          </p>
        </div>
      );
    }

    if (variant === 'compact') {
      return (
        <img
          src={safeUrl}
          alt={title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setMediaLoadError(true)}
          className="h-11 w-11 rounded-lg object-cover"
        />
      );
    }

    return (
      <img
        src={safeUrl}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setMediaLoadError(true)}
        className={`rounded-xl object-contain ${
          variant === 'preview' ? 'max-h-36 w-full' : 'max-h-56 w-full'
        }`}
      />
    );
  }

  // 4. External Video URL (Direct HTML5 video or safe YouTube/Vimeo embed)
  const resolved = resolveVideoSource(mediaUrl);

  if (variant === 'compact') {
    return (
      <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#EEF4F1] text-[#3B6E5C]">
        <Film className="h-4 w-4" />
      </div>
    );
  }

  if (resolved.kind === 'invalid' || mediaLoadError) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 px-4 py-3 text-center">
        <LottieBadge animationKey={animationKey} size={64} playing={playing} />
        <p className="text-[11px] text-[#6B6B66]">
          {mediaUrl && isSafeHttpUrl(mediaUrl)
            ? 'Не удалось воспроизвести видео встроенно'
            : 'Укажите корректную https:// ссылку на видео'}
        </p>
        {mediaUrl && isSafeHttpUrl(mediaUrl) && (
          <a
            href={mediaUrl.trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-[#E8E8E4] bg-white px-2.5 py-1 text-[11px] font-medium text-[#3B6E5C] hover:bg-[#F7F7F5]"
          >
            <ExternalLink className="h-3 w-3" />
            <span>Открыть видео</span>
          </a>
        )}
      </div>
    );
  }

  if (resolved.kind === 'embed') {
    return (
      <div className="w-full space-y-2">
        <div
          className={`relative w-full overflow-hidden rounded-xl border border-[#E8E8E4] bg-[#1C1C1A]/5 ${
            variant === 'preview' ? 'aspect-video max-h-40' : 'aspect-video max-h-60'
          }`}
        >
          <iframe
            src={resolved.embedUrl}
            title={title || 'Видео рутины'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="h-full w-full border-0"
          />
        </div>
        {mediaUrl && (
          <div className="flex items-center justify-between text-[11px] text-[#989892]">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-[#3B6E5C]" />
              {resolved.provider}
            </span>
            <a
              href={mediaUrl.trim()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#6B6B66] hover:text-[#1C1C1A]"
            >
              <ExternalLink className="h-3 w-3" />
              <span>Открыть отдельно</span>
            </a>
          </div>
        )}
      </div>
    );
  }

  // Direct HTML5 video (.mp4 / .webm / etc.)
  return (
    <video
      ref={videoRef}
      src={resolved.src}
      playsInline
      muted
      loop
      controls
      autoPlay={playing}
      onError={() => setMediaLoadError(true)}
      className={`w-full rounded-xl border border-[#E8E8E4] bg-black/5 object-contain ${
        variant === 'preview' ? 'max-h-40' : 'max-h-60'
      }`}
    />
  );
}
