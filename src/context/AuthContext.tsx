import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const DEMO_MODE_KEY = 'ritm_demo_mode_v1';

export type AuthMode = 'supabase' | 'demo' | 'unauthenticated';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  mode: AuthMode;
  loading: boolean;
  isSupabaseConfigured: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  enterDemoMode: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [demoMode, setDemoMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DEMO_MODE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session ?? null);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      if (nextSession) {
        setDemoMode(false);
        try {
          localStorage.removeItem(DEMO_MODE_KEY);
        } catch {
          // ignore storage errors
        }
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      return { error: 'Supabase не настроен в переменных окружения.' };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      return { error: error.message };
    }
    return { error: null };
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      return { error: 'Supabase не настроен в переменных окружения.' };
    }
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    if (error) {
      return { error: error.message };
    }
    return { error: null };
  }, []);

  const enterDemoMode = useCallback(() => {
    setDemoMode(true);
    try {
      localStorage.setItem(DEMO_MODE_KEY, 'true');
    } catch {
      // ignore storage errors
    }
  }, []);

  const signOut = useCallback(async () => {
    setDemoMode(false);
    try {
      localStorage.removeItem(DEMO_MODE_KEY);
    } catch {
      // ignore storage errors
    }
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
  }, []);

  const mode: AuthMode = session ? 'supabase' : demoMode ? 'demo' : 'unauthenticated';

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      mode,
      loading,
      isSupabaseConfigured,
      signIn,
      signUp,
      signOut,
      enterDemoMode,
    }),
    [session, mode, loading, signIn, signUp, signOut, enterDemoMode],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
