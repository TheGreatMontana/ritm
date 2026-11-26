interface ScaleSelectorProps {
  label: string;
  value: number | null;
  min: number;
  max: number;
  onChange: (next: number | null) => void;
  lowHint?: string;
  highHint?: string;
  valueCaption?: string;
}

export function ScaleSelector({
  label,
  value,
  min,
  max,
  onChange,
  lowHint,
  highHint,
  valueCaption,
}: ScaleSelectorProps) {
  const numbers: number[] = [];
  for (let i = min; i <= max; i++) {
    numbers.push(i);
  }

  // Keep touch targets generous on 390px iPhone while staying compact on desktop
  const gridClass =
    numbers.length === 11
      ? 'grid-cols-6 sm:grid-cols-11'
      : numbers.length === 10
        ? 'grid-cols-5 sm:grid-cols-10'
        : numbers.length === 5
          ? 'grid-cols-5'
          : 'grid-cols-5';

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-[#1C1C1A]">{label}</span>
        <span className="tabular-nums text-xs text-[#6B6B66]">
          {value !== null ? (valueCaption ?? `${value} / ${max}`) : '—'}
        </span>
      </div>

      <div className={`grid gap-1.5 ${gridClass}`}>
        {numbers.map((num) => {
          const selected = value === num;
          return (
            <button
              key={num}
              type="button"
              onClick={() => onChange(selected ? null : num)}
              aria-pressed={selected}
              className={`tabular-nums flex h-10 items-center justify-center rounded-lg border text-xs font-medium transition-all active:scale-[0.95] sm:h-9 ${
                selected
                  ? 'border-[#3B6E5C] bg-[#3B6E5C] text-white'
                  : 'border-[#E8E8E4] bg-[#FAFAF8] text-[#4C4C47] hover:border-[#C9DDD4] hover:bg-[#EEF4F1]/60'
              }`}
            >
              {num}
            </button>
          );
        })}
      </div>

      {(lowHint || highHint) && (
        <div className="flex items-center justify-between text-[11px] text-[#989892]">
          <span>{lowHint ?? ''}</span>
          <span>{highHint ?? ''}</span>
        </div>
      )}
    </div>
  );
}
