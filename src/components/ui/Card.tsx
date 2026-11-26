import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const paddingClass: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-7',
};

export function Card({ children, className = '', padding = 'md' }: CardProps) {
  return (
    <section
      className={`rounded-2xl border border-[#E8E8E4] bg-white shadow-[0_1px_2px_rgba(28,28,26,0.03)] ${paddingClass[padding]} ${className}`}
    >
      {children}
    </section>
  );
}
