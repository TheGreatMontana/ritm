import { useState, type FormEvent } from 'react';
import { Lock, Mail, ArrowRight, HardDrive } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n';
import { Card } from '../ui/Card';

export function AuthScreen() {
  const { signIn, signUp, enterDemoMode, isSupabaseConfigured } = useAuth();
  const { t } = useI18n();

  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setInfo(null);

    if (!email.trim() || password.length < 6) {
      setError('Укажите корректный email и пароль не короче 6 символов.');
      return;
    }

    setSubmitting(true);
    const result = isRegister
      ? await signUp(email, password)
      : await signIn(email, password);
    setSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    if (isRegister) {
      setInfo(t.auth.signUpSuccess);
      setIsRegister(false);
    }
  };

  return (
    <div className="safe-top safe-bottom flex min-h-dvh flex-col items-center justify-center bg-[#F7F7F5] px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#C9DDD4] bg-[#EEF4F1]">
            <span className="h-4 w-4 rounded-full bg-[#3B6E5C]" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1C1C1A]">
            {t.app.name}
          </h1>
          <p className="mt-1.5 text-sm text-[#6B6B66]">{t.auth.subtitle}</p>
        </div>

        <Card padding="lg">
          {!isSupabaseConfigured && (
            <div className="mb-5 rounded-xl border border-[#E8DEC8] bg-[#FDF6E9] px-4 py-3 text-xs leading-relaxed text-[#7E5414]">
              <p className="font-medium">{t.auth.envMissingTitle}</p>
              <p className="mt-1 opacity-90">{t.auth.envMissingBody}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-xs font-medium text-[#6B6B66]"
              >
                {t.auth.emailLabel}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#989892]" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.auth.emailPlaceholder}
                  disabled={!isSupabaseConfigured || submitting}
                  className="w-full rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] py-2.5 pr-3.5 pl-10 text-sm text-[#1C1C1A] placeholder:text-[#989892] focus:border-[#3B6E5C] focus:bg-white focus:outline-none disabled:opacity-50"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-xs font-medium text-[#6B6B66]"
              >
                {t.auth.passwordLabel}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#989892]" />
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.auth.passwordPlaceholder}
                  disabled={!isSupabaseConfigured || submitting}
                  className="w-full rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] py-2.5 pr-3.5 pl-10 text-sm text-[#1C1C1A] placeholder:text-[#989892] focus:border-[#3B6E5C] focus:bg-white focus:outline-none disabled:opacity-50"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-[#EED3CE] bg-[#FBEFEE] px-3.5 py-2.5 text-xs text-[#A84432]">
                {error}
              </div>
            )}

            {info && (
              <div className="rounded-xl border border-[#C9DDD4] bg-[#EEF4F1] px-3.5 py-2.5 text-xs text-[#2F594A]">
                {info}
              </div>
            )}

            <button
              type="submit"
              disabled={!isSupabaseConfigured || submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3B6E5C] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2F594A] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>
                {submitting
                  ? t.common.loading
                  : isRegister
                    ? t.auth.signUpButton
                    : t.auth.signInButton}
              </span>
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>

            {isSupabaseConfigured && (
              <button
                type="button"
                onClick={() => {
                  setIsRegister((prev) => !prev);
                  setError(null);
                  setInfo(null);
                }}
                className="w-full text-center text-xs text-[#6B6B66] transition-colors hover:text-[#1C1C1A]"
              >
                {isRegister ? t.auth.switchToSignIn : t.auth.switchToSignUp}
              </button>
            )}
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E8E8E4]" />
            <span className="text-[11px] uppercase tracking-wider text-[#989892]">
              или
            </span>
            <div className="h-px flex-1 bg-[#E8E8E4]" />
          </div>

          <button
            type="button"
            onClick={enterDemoMode}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E8E8E4] bg-[#FAFAF8] px-4 py-2.5 text-sm font-medium text-[#1C1C1A] transition-colors hover:border-[#D7D7D0] hover:bg-[#F1F1EE]"
          >
            <HardDrive className="h-4 w-4 text-[#6B6B66]" />
            <span>{t.auth.demoButton}</span>
          </button>
          <p className="mt-2 text-center text-[11px] text-[#989892]">
            {t.auth.demoNote}
          </p>
        </Card>

        <p className="px-4 text-center text-xs leading-relaxed text-[#989892]">
          {t.app.nonMedicalNotice}
        </p>
      </div>
    </div>
  );
}
