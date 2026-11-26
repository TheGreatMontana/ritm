import type { ReactNode } from 'react';
import {
  Sun,
  ListChecks,
  UtensilsCrossed,
  LineChart,
  LogOut,
  Cloud,
  HardDrive,
  Globe,
} from 'lucide-react';
import type { NavTab } from '../../types/domain';
import { useI18n } from '../../i18n';
import { useAuth } from '../../context/AuthContext';
import { formatLongDateRu, getTodayIso } from '../../lib/dates';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: NavTab; icon: typeof Sun }> = [
  { id: 'today', icon: Sun },
  { id: 'routines', icon: ListChecks },
  { id: 'nutrition', icon: UtensilsCrossed },
  { id: 'trends', icon: LineChart },
];

export function AppShell({ activeTab, onSelectTab, children }: AppShellProps) {
  const { t } = useI18n();
  const { mode, user, signOut } = useAuth();
  const todayLabel = formatLongDateRu(getTodayIso());

  return (
    <div className="min-h-dvh bg-[#F7F7F5] text-[#1C1C1A]">
      {/* Desktop Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[#E8E8E4] bg-[#FBFAF8] px-4 py-6 md:flex">
        <div className="mb-8 flex items-center gap-3 px-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#C9DDD4] bg-[#EEF4F1]">
            <span className="h-3 w-3 rounded-full bg-[#3B6E5C]" />
          </div>
          <div>
            <div className="text-base font-semibold tracking-tight text-[#1C1C1A]">
              {t.app.name}
            </div>
            <div className="text-[11px] text-[#6B6B66]">{t.app.subtitle}</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1" aria-label="Основная навигация">
          {NAV_ITEMS.map(({ id, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#EEF4F1] text-[#2F594A]'
                    : 'text-[#6B6B66] hover:bg-[#F1F1EE] hover:text-[#1C1C1A]'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] ${
                    active ? 'text-[#3B6E5C]' : 'text-[#8B8B85]'
                  }`}
                  strokeWidth={active ? 2.2 : 1.8}
                />
                <span>{t.nav[id]}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-[#E8E8E4] pt-4">
          <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs text-[#6B6B66] border border-[#E8E8E4]">
            {mode === 'supabase' ? (
              <Cloud className="h-3.5 w-3.5 shrink-0 text-[#3B6E5C]" />
            ) : (
              <HardDrive className="h-3.5 w-3.5 shrink-0 text-[#8B8B85]" />
            )}
            <span className="truncate">
              {mode === 'supabase'
                ? (user?.email ?? t.app.syncCloud)
                : t.app.syncDemo}
            </span>
          </div>

          <div className="flex items-center justify-between px-2 text-[11px] text-[#989892]">
            <span className="flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5" />
              {t.app.languageHint}
            </span>
            <button
              type="button"
              onClick={() => void signOut()}
              className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#6B6B66] transition-colors hover:bg-[#F1F1EE] hover:text-[#1C1C1A]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{t.app.signOut}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar (respects iPhone notch / Dynamic Island safe-area) */}
      <header className="safe-top sticky top-0 z-20 border-b border-[#E8E8E4]/80 bg-[#F7F7F5]/90 backdrop-blur-md md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#C9DDD4] bg-[#EEF4F1]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#3B6E5C]" />
            </div>
            <div>
              <h1 className="text-sm font-semibold leading-none text-[#1C1C1A]">
                {t.nav[activeTab]}
              </h1>
              <p className="mt-0.5 text-[11px] capitalize text-[#6B6B66]">
                {todayLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center gap-1 rounded-full border border-[#E8E8E4] bg-white px-2.5 py-1 text-[11px] text-[#6B6B66]"
              title={mode === 'supabase' ? t.app.syncCloud : t.app.syncDemo}
            >
              {mode === 'supabase' ? (
                <Cloud className="h-3 w-3 text-[#3B6E5C]" />
              ) : (
                <HardDrive className="h-3 w-3 text-[#8B8B85]" />
              )}
              <span>{mode === 'supabase' ? 'Облако' : 'Демо'}</span>
            </span>

            <button
              type="button"
              onClick={() => void signOut()}
              aria-label={t.app.signOut}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E8E4] bg-white text-[#6B6B66] active:bg-[#F1F1EE]"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="pb-mobile-nav md:ml-64 md:pb-12">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 md:px-8 md:py-8">
          <div className="mb-6 hidden items-end justify-between md:flex">
            <div>
              <p className="text-xs font-medium capitalize text-[#6B6B66]">
                {todayLabel}
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#1C1C1A]">
                {t.nav[activeTab]}
              </h1>
            </div>
            <p className="max-w-xs text-right text-[11px] leading-snug text-[#989892]">
              {t.app.nonMedicalNotice}
            </p>
          </div>

          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar (iPhone safe-area aware) */}
      <nav
        aria-label="Нижняя навигация"
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-[#E8E8E4] bg-white/92 backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 px-2 pt-1.5 pb-1">
          {NAV_ITEMS.map(({ id, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors ${
                  active ? 'text-[#3B6E5C]' : 'text-[#8B8B85]'
                }`}
              >
                <Icon
                  className="h-5 w-5"
                  strokeWidth={active ? 2.2 : 1.75}
                />
                <span>{t.nav[id]}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
