import { useEffect, useState } from 'react';
import { ChevronRightIcon, UsersIcon } from 'lucide-react';
import { ACTIONS, ROLE_NAMES, type ModerationAction } from '@/components/moderation/actions';
import { MODERATION_CATEGORIES, type ModerationCategory } from '@/components/moderation/categories';
import { WarnUserModal } from '@/components/moderation/WarnUserModal';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field, FieldLabel } from '@/components/ui/field';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { PagedList } from '@/components/ui/PagedList';
import { PageHeader } from '@/components/ui/PageHeader';
import { RoleBadge } from '@/components/ui/RoleBadge';
import { SearchField } from '@/components/ui/SearchField';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth, type Profile } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useDebounced } from '@/hooks/useDebounced';
import { useOverview } from '@/hooks/useOverview';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';
import { APP_URL } from '@/lib/app';
import { fullDate, timeAgo } from '@/lib/time';

interface Account extends Profile {
    is_banned: boolean;
    reputation: number;
    semester: number | null;
    career: { id: string; name: string } | null;
    created_at: string;
    warnings: [{ count: number }];
}
interface History { warnings: { id: string; category: string; message: string; created_at: string }[]; actions: ModerationAction[] }

const Suspended = () => <span className="rounded-md bg-destructive px-1.5 py-0.5 text-xs font-medium text-destructive-foreground">Suspendida</span>;

export function AccountsPage() {
    const { stats } = useOverview();
    const [search, setSearch] = useState('');
    const term = useDebounced(search.trim());
    const [openId, setOpenId] = useState<string | null>(null);
    const list = usePagedList<Account>(`/admin/users?limit=20${term ? `&search=${encodeURIComponent(term)}` : ''}`, 'users');
    const open = list.items?.find(a => a.id === openId);

    return (
        <>
            <PageHeader title="Cuentas" description={stats ? `${stats.totalUsers.toLocaleString('es-MX')} en total, ${stats.bannedUsers} suspendidas.` : undefined} />
            <div className="border-b px-4 pb-4 lg:px-8"><SearchField value={search} onChange={setSearch} label="Buscar por nombre o correo" /></div>
            <PagedList list={list} label="Cuentas" empty={<EmptyState icon={UsersIcon} title="Sin resultados" description="Prueba con otra parte del nombre o del correo." />}>
                {account => {
                    const warnings = account.warnings[0]?.count ?? 0;
                    return (
                        <li key={account.id} className="border-b">
                            <button type="button" onClick={() => setOpenId(account.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent lg:px-8">
                                <Avatar name={account.full_name} url={account.avatar_url} />
                                <span className="min-w-0 flex-1 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-center lg:gap-4">
                                    <span className="block min-w-0">
                                        <span className="flex min-w-0 items-center gap-2"><span className="truncate font-medium">{account.full_name || 'Sin nombre'}</span><RoleBadge role={account.role} />{account.is_banned && <Suspended />}</span>
                                        <span className="block truncate text-sm text-muted-foreground">{account.email}</span>
                                    </span>
                                    <span className="hidden min-w-0 truncate text-sm text-muted-foreground lg:block">{account.career?.name ?? 'Sin carrera'}</span>
                                </span>
                                {warnings > 0 && <span className="shrink-0 text-sm font-medium text-warning">{warnings} {warnings === 1 ? 'advertencia' : 'advertencias'}</span>}
                                <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                            </button>
                        </li>
                    );
                }}
            </PagedList>
            {open && <AccountSheet key={open.id} account={open} onClose={() => setOpenId(null)} onChange={change => list.update(open.id, change)} onDelete={() => { setOpenId(null); list.remove(open.id); }} />}
        </>
    );
}

function AccountSheet({ account, onClose, onChange, onDelete }: { account: Account; onClose: () => void; onChange: (change: Partial<Account>) => void; onDelete: () => void }) {
    const { session, profile } = useAuth();
    const toast = useToast();
    const { refresh } = useOverview();
    const token = session?.access_token;
    const isMe = profile?.id === account.id;
    const [role, setRole] = useState(account.role);
    const [asking, setAsking] = useState<'role' | 'ban' | 'delete' | 'warn' | null>(null);
    const [busy, setBusy] = useState(false);
    const [history, setHistory] = useState<History | 'failed' | null>(null);
    const [version, setVersion] = useState(0);

    useEffect(() => {
        let active = true;
        api<History>(`/moderation/users/${account.id}/history`, { token })
            .then(data => { if (active) setHistory(data); })
            .catch(() => { if (active) setHistory('failed'); });
        return () => { active = false; };
    }, [account.id, token, version]);

    const run = async (action: () => Promise<void>) => {
        setBusy(true);
        try {
            await action();
            setAsking(null);
            refresh();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo guardar');
        } finally {
            setBusy(false);
        }
    };
    const change = (values: { role?: Profile['role']; is_banned?: boolean }, done: string) => run(async () => {
        await api('/admin/users', { method: 'PATCH', token, body: JSON.stringify({ user_id: account.id, ...values }) });
        onChange(values);
        setVersion(n => n + 1);
        toast.success(done);
    });
    const erase = () => run(async () => {
        await api(`/admin/users?user_id=${account.id}`, { method: 'DELETE', token });
        toast.success('Cuenta eliminada');
        onDelete();
    });
    const warn = async (category: ModerationCategory, message: string) => {
        await api(`/moderation/users/${account.id}/warn`, { method: 'POST', token, body: JSON.stringify({ category, message }) });
        onChange({ warnings: [{ count: (account.warnings[0]?.count ?? 0) + 1 }] });
        setVersion(n => n + 1);
        refresh();
        toast.success('Advertencia enviada');
    };

    return (
        <>
            <Sheet open onOpenChange={next => { if (!next) onClose(); }} title="Cuenta">
                <div className="space-y-6 p-4">
                    <div className="flex items-center gap-4">
                        <Avatar name={account.full_name} url={account.avatar_url} size="lg" />
                        <div className="min-w-0">
                            <p className="font-display text-xl">{account.full_name || 'Sin nombre'}</p>
                            <p className="break-all text-sm text-muted-foreground">{account.email}</p>
                            <p className="mt-1 flex gap-1.5"><RoleBadge role={account.role} />{account.is_banned && <Suspended />}</p>
                        </div>
                    </div>
                    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-1.5 text-sm [&_dt]:text-muted-foreground">
                        <dt>Carrera</dt><dd>{account.career?.name ?? 'Sin elegir'}{account.semester ? `, semestre ${account.semester}` : ''}</dd>
                        <dt>Reputación</dt><dd className="tabular-nums">{account.reputation}</dd>
                        <dt>Desde</dt><dd>{fullDate(account.created_at)}</dd>
                    </dl>
                    <a href={`${APP_URL}/profile/${account.id}`} target="_blank" rel="noreferrer" className="inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline">Ver su perfil en PotroNET</a>

                    {isMe ? <p className="rounded-lg bg-muted p-3 text-sm">Es tu cuenta. No puedes cambiar tu propio rol, suspenderte ni eliminarte.</p> : (
                        <>
                            <Field>
                                <FieldLabel htmlFor="role">Rol</FieldLabel>
                                <div className="flex gap-2">
                                    <NativeSelect id="role" value={role} onChange={e => setRole(e.target.value as Profile['role'])} className="flex-1">
                                        {Object.entries(ROLE_NAMES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                                    </NativeSelect>
                                    <Button className="h-10" variant="outline" disabled={role === account.role} onClick={() => setAsking('role')}>Cambiar</Button>
                                </div>
                            </Field>
                            <div className="flex flex-wrap gap-2">
                                {!account.is_banned && <Button variant="outline" onClick={() => setAsking('warn')}>Advertir</Button>}
                                <Button variant="outline" onClick={() => setAsking('ban')}>{account.is_banned ? 'Reactivar cuenta' : 'Suspender cuenta'}</Button>
                                <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setAsking('delete')}>Eliminar cuenta</Button>
                            </div>
                        </>
                    )}

                    <section>
                        <h3 className="font-display border-b-2 border-foreground pb-2 text-lg">Historial</h3>
                        {history === null && <p className="py-4"><Spinner /></p>}
                        {history === 'failed' && <p className="py-3 text-sm text-muted-foreground">No se pudo cargar el historial.</p>}
                        {history && history !== 'failed' && <Timeline history={history} />}
                    </section>
                </div>
            </Sheet>

            {asking === 'warn' && <WarnUserModal isOpen onClose={() => setAsking(null)} onConfirm={warn} userName={account.full_name} />}
            <ConfirmDialog open={asking === 'role'} onOpenChange={() => setAsking(null)} title={`Cambiar rol a ${ROLE_NAMES[role]}`} confirmLabel="Cambiar rol" destructive={role !== 'user'} busy={busy} onConfirm={() => change({ role }, 'Rol actualizado')}>
                {role === 'sudo' && `${account.full_name} podrá hacer todo lo que haces tú: suspender y eliminar cuentas, dar roles y mandar avisos.`}
                {role === 'admin' && `${account.full_name} podrá ver reportes, retirar contenido y advertir a otras cuentas.`}
                {role === 'user' && `${account.full_name} dejará de tener permisos del equipo.`}
            </ConfirmDialog>
            <ConfirmDialog
                open={asking === 'ban'} onOpenChange={() => setAsking(null)} title={account.is_banned ? 'Reactivar cuenta' : 'Suspender cuenta'} confirmLabel={account.is_banned ? 'Reactivar' : 'Suspender'}
                destructive={!account.is_banned} busy={busy} onConfirm={() => change({ is_banned: !account.is_banned }, account.is_banned ? 'Cuenta reactivada' : 'Cuenta suspendida')}
            >
                {account.is_banned ? `${account.full_name} podrá volver a entrar y se verá otra vez lo que publicó.` : `${account.full_name} no podrá entrar y su contenido dejará de verse. Puedes reactivarla después.`}
            </ConfirmDialog>
            <ConfirmDialog open={asking === 'delete'} onOpenChange={() => setAsking(null)} title="Eliminar cuenta" confirmLabel="Eliminar" busy={busy} onConfirm={erase}>
                Se borran para siempre la cuenta de {account.full_name}, sus publicaciones, mensajes, reseñas y archivos. Si solo quieres impedirle entrar, suspéndela.
            </ConfirmDialog>
        </>
    );
}

function Timeline({ history }: { history: History }) {
    const entries = [
        ...history.warnings.map(w => ({ id: w.id, at: w.created_at, title: `Advertencia: ${MODERATION_CATEGORIES.find(c => c.value === w.category)?.label ?? w.category}`, text: w.message })),
        // Las advertencias ya salen arriba con su mensaje
        ...history.actions.filter(a => a.action_type !== 'warn_user').map(a => ({
            id: a.id, at: a.created_at, text: a.reason,
            title: `${a.moderator?.full_name ?? 'Alguien que ya no está'} ${(ACTIONS[a.action_type] ?? a.action_type).replace(/ (de|a)$/, '')}${a.meta?.new_role ? ` a ${ROLE_NAMES[a.meta.new_role]}` : ''}`,
        })),
    ].sort((a, b) => b.at.localeCompare(a.at));
    if (entries.length === 0) return <p className="py-3 text-sm text-muted-foreground">Sin advertencias ni sanciones.</p>;
    return (
        <ul>
            {entries.map(entry => (
                <li key={entry.id} className="border-b py-2.5 text-sm">
                    <p><span className="font-medium">{entry.title}</span> <time dateTime={entry.at} title={fullDate(entry.at)} className="text-muted-foreground">{timeAgo(entry.at)}</time></p>
                    {entry.text && <p className="text-muted-foreground [overflow-wrap:anywhere]">{entry.text}</p>}
                </li>
            ))}
        </ul>
    );
}
