import { useCallback, useEffect, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
    BellIcon, BookOpenIcon, CloudOffIcon, ExternalLinkIcon, FileTextIcon, FlagIcon, GraduationCapIcon,
    HistoryIcon, HouseIcon, LogOutIcon, MenuIcon, UsersIcon, type LucideIcon,
} from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Wordmark } from '@/components/brand/Wordmark';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth, type Profile } from '@/contexts/AuthContext';
import { useTheme, type ThemePreference } from '@/contexts/ThemeContext';
import type { Stats } from '@/hooks/useOverview';
import { api } from '@/lib/api';
import { APP_URL } from '@/lib/app';
import { cn } from '@/lib/utils';

interface NavItem { to: string; label: string; icon: LucideIcon; pending?: (stats: Stats) => number }

const NAV: NavItem[][] = [
    [{ to: '/', label: 'Inicio', icon: HouseIcon }],
    [
        { to: '/reports', label: 'Reportes', icon: FlagIcon, pending: s => s.pendingReports },
        { to: '/publications', label: 'Publicaciones', icon: FileTextIcon },
        { to: '/users', label: 'Cuentas', icon: UsersIcon },
    ],
    [
        { to: '/professors', label: 'Profesores', icon: GraduationCapIcon, pending: s => s.pendingProfessorRequests + s.pendingNicknames },
        { to: '/subjects', label: 'Materias', icon: BookOpenIcon },
    ],
    [
        { to: '/notifications', label: 'Avisos', icon: BellIcon },
        { to: '/moderation-log', label: 'Bitácora', icon: HistoryIcon },
    ],
];

const THEMES: { value: ThemePreference; label: string }[] = [
    { value: 'system', label: 'Automático' }, { value: 'light', label: 'Claro' }, { value: 'dark', label: 'Oscuro' },
];

export function AdminLayout() {
    const { session, loading, profile, profileError, retryProfile, signOut } = useAuth();
    if (loading) return <Waiting />;
    if (!session) return <Navigate to="/login" replace />;
    if (profileError) {
        return (
            <main className="flex min-h-dvh items-center justify-center">
                <EmptyState icon={CloudOffIcon} title="No se pudo entrar" description={profileError} action={<Button variant="outline" onClick={retryProfile}>Reintentar</Button>} />
            </main>
        );
    }
    if (!profile) return <Waiting />;
    if (profile.role !== 'sudo') {
        return (
            <AuthLayout
                title="Este panel es solo para Administración"
                description={profile.role === 'admin' ? 'Tú moderas desde PotroNET, en la sección Moderación.' : <>Entraste como <strong className="break-all text-foreground">{profile.email}</strong>, que es una cuenta de estudiante.</>}
            >
                <div className="flex flex-col gap-2">
                    <Button asChild size="lg"><a href={profile.role === 'admin' ? `${APP_URL}/moderation` : APP_URL}>Ir a PotroNET</a></Button>
                    <Button size="lg" variant="outline" onClick={signOut}>Entrar con otra cuenta</Button>
                </div>
            </AuthLayout>
        );
    }
    return <Panel profile={profile} token={session.access_token} />;
}

const Waiting = () => <div className="flex min-h-dvh items-center justify-center"><Spinner className="size-6" /></div>;

function Panel({ profile, token }: { profile: Profile; token: string }) {
    const { pathname } = useLocation();
    const [stats, setStats] = useState<Stats | null>(null);
    const [failed, setFailed] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

    const refresh = useCallback(() => {
        api<{ stats: Stats }>('/admin/stats', { token })
            .then(data => { setStats(data.stats); setFailed(false); })
            .catch(() => setFailed(true));
    }, [token]);
    useEffect(refresh, [refresh]);
    useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

    return (
        <div className="lg:grid lg:min-h-dvh lg:grid-cols-[16rem_minmax(0,1fr)]">
            <header className="pt-safe sticky top-0 z-40 bg-ink text-white lg:hidden">
                <div className="flex h-14 items-center justify-between px-4">
                    <Brand />
                    <button type="button" onClick={() => setMenuOpen(true)} aria-label="Abrir menú" className="-mr-2 flex size-11 items-center justify-center"><MenuIcon className="size-6" /></button>
                </div>
            </header>
            <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto bg-ink text-white lg:flex">
                <div className="px-6 pb-4 pt-7"><Brand /></div>
                <Nav stats={stats} />
                <Account profile={profile} />
            </aside>
            <Sheet open={menuOpen} onOpenChange={setMenuOpen} title="Menú" hideHeader>
                <div className="bg-ink pt-3 text-white">
                    <Nav stats={stats} onNavigate={() => setMenuOpen(false)} />
                    <Account profile={profile} />
                </div>
            </Sheet>

            <main className="mx-auto w-full min-w-0 max-w-5xl pb-16">
                <Outlet context={{ stats, failed, refresh }} />
            </main>
        </div>
    );
}

function Brand() {
    return (
        <NavLink to="/" className="inline-flex items-end gap-2" aria-label="Administración de PotroNET, inicio">
            <Wordmark onBrand className="h-6" />
            <span className="text-xs font-semibold leading-none text-white/70">Admin</span>
        </NavLink>
    );
}

function Nav({ stats, onNavigate }: { stats: Stats | null; onNavigate?: () => void }) {
    return (
        <nav aria-label="Secciones" className="flex-1 px-3">
            {NAV.map((group, i) => (
                <ul key={i} className={cn('space-y-0.5 py-2', i > 0 && 'border-t border-ink-line')}>
                    {group.map(({ to, label, icon: Icon, pending }) => {
                        const count = stats && pending ? pending(stats) : 0;
                        return (
                            <li key={to}>
                                <NavLink
                                    to={to}
                                    end={to === '/'}
                                    onClick={onNavigate}
                                    className={({ isActive }) => cn('corner-cut flex h-11 items-center gap-3 px-3 text-sm transition-colors lg:h-10', isActive ? 'bg-cobalt font-semibold text-white' : 'text-white/75 hover:bg-ink-line hover:text-white')}
                                >
                                    <Icon className="size-5 shrink-0" aria-hidden="true" />
                                    <span className="flex-1">{label}</span>
                                    {count > 0 && <span className="min-w-5 rounded-full bg-electric px-1.5 text-center text-xs font-bold leading-5 tabular-nums text-ink">{count}<span className="sr-only"> por atender</span></span>}
                                </NavLink>
                            </li>
                        );
                    })}
                </ul>
            ))}
        </nav>
    );
}

function Account({ profile }: { profile: Profile }) {
    const { signOut } = useAuth();
    const { preference, setPreference } = useTheme();
    return (
        <div className="border-t border-ink-line p-3">
            <div className="flex items-center gap-3 px-2 py-2">
                <Avatar name={profile.full_name} url={profile.avatar_url} size="sm" />
                <div className="min-w-0 text-sm">
                    <p className="truncate font-semibold">{profile.full_name}</p>
                    <p className="truncate text-xs text-white/70">{profile.email.split('@')[0]}</p>
                </div>
            </div>
            <div role="radiogroup" aria-label="Tema" className="my-2 grid grid-cols-3 rounded-lg border border-ink-line p-0.5">
                {THEMES.map(({ value, label }) => (
                    <button key={value} type="button" role="radio" aria-checked={preference === value} onClick={() => setPreference(value)} className={cn('h-8 rounded-md text-xs transition-colors', preference === value ? 'bg-ink-line font-semibold text-white' : 'text-white/70 hover:text-white')}>{label}</button>
                ))}
            </div>
            <a href={APP_URL} target="_blank" rel="noreferrer" className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-white/75 hover:bg-ink-line hover:text-white"><ExternalLinkIcon className="size-4" aria-hidden="true" />Abrir PotroNET</a>
            <button type="button" onClick={signOut} className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm text-white/75 hover:bg-ink-line hover:text-white"><LogOutIcon className="size-4" aria-hidden="true" />Cerrar sesión</button>
        </div>
    );
}
