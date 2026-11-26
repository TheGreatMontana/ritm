import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppDataProvider } from './context/AppDataContext';
import { I18nProvider, useI18n } from './i18n';
import { AuthScreen } from './components/auth/AuthScreen';
import { AppShell } from './components/layout/AppShell';
import { TodayView } from './components/today/TodayView';
import { RoutinesView } from './components/routines/RoutinesView';
import { FocusTimerModal } from './components/routines/FocusTimerModal';
import { NutritionView } from './components/nutrition/NutritionView';
import { TrendsView } from './components/trends/TrendsView';
import type { NavTab, Routine } from './types/domain';

function WorkspaceRouter() {
  const { mode, loading } = useAuth();
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [focusRoutine, setFocusRoutine] = useState<Routine | null>(null);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F7F7F5] text-sm text-[#6B6B66]">
        {t.auth.loading}
      </div>
    );
  }

  if (mode === 'unauthenticated') {
    return <AuthScreen />;
  }

  return (
    <AppDataProvider>
      <AppShell activeTab={activeTab} onSelectTab={setActiveTab}>
        <div key={activeTab} className="animate-tab-enter">
          {activeTab === 'today' && (
            <TodayView
              onStartFocus={setFocusRoutine}
              onGoToRoutines={() => setActiveTab('routines')}
            />
          )}
          {activeTab === 'routines' && (
            <RoutinesView onStartFocus={setFocusRoutine} />
          )}
          {activeTab === 'nutrition' && <NutritionView />}
          {activeTab === 'trends' && <TrendsView />}
        </div>
      </AppShell>

      {focusRoutine && (
        <FocusTimerModal
          routine={focusRoutine}
          onClose={() => setFocusRoutine(null)}
        />
      )}
    </AppDataProvider>
  );
}

export function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <WorkspaceRouter />
      </AuthProvider>
    </I18nProvider>
  );
}

export default App;
