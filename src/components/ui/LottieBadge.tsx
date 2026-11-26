import { useEffect, useMemo, useRef } from 'react';
import { LottieLight, type LottieHandle } from 'lottie-react';
import { LOTTIE_ANIMATIONS } from '../../assets/lottie/animations';
import type { LottieAnimationKey } from '../../types/domain';

interface LottieBadgeProps {
  animationKey: LottieAnimationKey;
  size?: number;
  playing?: boolean;
  className?: string;
}

export function LottieBadge({
  animationKey,
  size = 56,
  playing = true,
  className = '',
}: LottieBadgeProps) {
  const lottieRef = useRef<LottieHandle>(null);

  const animationData = useMemo(
    () => structuredClone(LOTTIE_ANIMATIONS[animationKey]),
    [animationKey],
  );

  useEffect(() => {
    const handle = lottieRef.current;
    if (!handle) return;
    if (playing) {
      handle.play();
    } else {
      handle.pause();
    }
  }, [playing]);

  return (
    <LottieLight
      lottieRef={lottieRef}
      src={animationData}
      loop
      autoplay={playing}
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`shrink-0 select-none ${className}`}
    />
  );
}
