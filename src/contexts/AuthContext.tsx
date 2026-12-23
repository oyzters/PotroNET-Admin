import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { api, ApiError } from '@/lib/api';
import { supabase } from '@/lib/supabase';

export interface Profile {
    id: string;
    email: string;
    full_name: string;
    avatar_url: string | null;
    role: 'user' | 'admin' | 'sudo';
}

interface AuthContextType {
    session: Session | null;
    /** Todavía no se sabe si hay sesión. */
    loading: boolean;
    profile: Profile | null;
    profileError: string;
    retryProfile: () => void;
    signIn: (email: string, password: string) => Promise<void>;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState(true);
    const [loaded, setLoaded] = useState<{ userId: string; profile: Profile | null; error: string } | null>(null);
    const [attempt, setAttempt] = useState(0);
    const token = session?.access_token;
    const userId = session?.user.id;

    useEffect(() => {
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
            setSession(next);
            setLoading(false);
        });
        return () => subscription.unsubscribe();
    }, []);

    const known = !!loaded?.profile && loaded.userId === userId;
    useEffect(() => {
        if (!token || !userId || known) return;
        let active = true;
        api<{ user: Profile }>('/auth/me', { token })
            .then(data => { if (active) setLoaded({ userId, profile: data.user, error: '' }); })
            .catch((e: unknown) => {
                if (!active) return;
                // 401 o 403: la sesión ya no vale o la cuenta está suspendida
                if (e instanceof ApiError && (e.status === 401 || e.status === 403)) void supabase.auth.signOut({ scope: 'local' });
                else setLoaded({ userId, profile: null, error: e instanceof Error ? e.message : 'No se pudo cargar tu cuenta' });
            });
        return () => { active = false; };
    }, [token, userId, known, attempt]);

    const signIn = useCallback(async (email: string, password: string) => {
        const data = await api<{ session: { access_token: string; refresh_token: string } }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
        const { error } = await supabase.auth.setSession(data.session);
        if (error) throw error;
    }, []);
    const signOut = useCallback(async () => { await supabase.auth.signOut({ scope: 'local' }); }, []);
    const retryProfile = useCallback(() => { setLoaded(null); setAttempt(n => n + 1); }, []);

    const current = loaded?.userId === userId ? loaded : null;
    const profile = current?.profile ?? null;
    const profileError = current?.error ?? '';
    const value = useMemo(() => ({ session, loading, profile, profileError, retryProfile, signIn, signOut }), [session, loading, profile, profileError, retryProfile, signIn, signOut]);
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
}
