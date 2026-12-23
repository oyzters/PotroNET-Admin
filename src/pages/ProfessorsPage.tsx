import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { GraduationCapIcon, PencilIcon, PlusIcon, StarIcon } from 'lucide-react';
import { ProfessorSheet, type ProfessorForm } from '@/components/ProfessorSheet';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PagedList } from '@/components/ui/PagedList';
import { PageHeader } from '@/components/ui/PageHeader';
import { SearchField } from '@/components/ui/SearchField';
import { Tabs } from '@/components/ui/Tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useDebounced } from '@/hooks/useDebounced';
import { useOverview } from '@/hooks/useOverview';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';
import { fullDate, timeAgo } from '@/lib/time';

interface Professor {
    id: string;
    full_name: string;
    email: string | null;
    department: string | null;
    career_id: string | null;
    avg_rating: number;
    total_reviews: number;
    is_approved: boolean;
    nickname: string | null;
    career: { id: string; name: string } | null;
}
interface Request {
    id: string;
    professor_name: string;
    department: string | null;
    career_id: string | null;
    reason: string | null;
    nickname: string | null;
    created_at: string;
    requester: { full_name: string } | null;
    career: { name: string } | null;
}
interface Suggestion { id: string; nickname: string; created_at: string; professor: { full_name: string; nickname: string | null } | null; suggester: { full_name: string } | null }

const TABS = ['list', 'requests', 'nicknames'] as const;
type Tab = typeof TABS[number];

export function ProfessorsPage() {
    const { stats } = useOverview();
    const [params, setParams] = useSearchParams();
    const tab = TABS.find(t => t === params.get('tab')) ?? 'list';
    return (
        <>
            <PageHeader title="Profesores" description="El catálogo que la comunidad reseña." />
            <Tabs<Tab> label="Profesores" value={tab} onChange={next => setParams(next === 'list' ? {} : { tab: next }, { replace: true })} tabs={[
                { id: 'list', label: 'Catálogo' },
                { id: 'requests', label: 'Pedidos', count: stats?.pendingProfessorRequests || null },
                { id: 'nicknames', label: 'Apodos', count: stats?.pendingNicknames || null },
            ]} />
            <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
                {tab === 'list' && <Catalog />}
                {tab === 'requests' && <Requests />}
                {tab === 'nicknames' && <Nicknames />}
            </div>
        </>
    );
}

const toForm = (p: Professor): ProfessorForm => ({ full_name: p.full_name, nickname: p.nickname ?? '', career_id: p.career_id ?? '', department: p.department ?? '', email: p.email ?? '', is_approved: p.is_approved });

function Catalog() {
    const { session } = useAuth();
    const toast = useToast();
    const { refresh } = useOverview();
    const token = session?.access_token;
    const [search, setSearch] = useState('');
    const term = useDebounced(search.trim());
    const [editing, setEditing] = useState<Professor | 'new' | null>(null);
    const list = usePagedList<Professor>(`/admin/professors?limit=30${term ? `&search=${encodeURIComponent(term)}` : ''}`, 'professors');
    const current = editing !== 'new' ? editing : null;

    const save = async (form: ProfessorForm) => {
        const { professor } = await api<{ professor: Professor }>('/admin/professors', { method: current ? 'PATCH' : 'POST', token, body: JSON.stringify({ id: current?.id, ...form }) });
        if (current) list.update(professor.id, professor); else list.reload();
        refresh();
        toast.success(current ? 'Cambios guardados' : 'Profesor agregado');
    };
    const remove = async () => {
        await api(`/admin/professors?id=${current!.id}`, { method: 'DELETE', token });
        list.remove(current!.id);
        refresh();
        toast.success('Profesor eliminado');
    };

    return (
        <>
            <div className="flex gap-3 border-b px-4 py-4 lg:px-8">
                <div className="min-w-0 flex-1"><SearchField value={search} onChange={setSearch} label="Buscar por nombre o apodo" /></div>
                <Button size="lg" onClick={() => setEditing('new')}><PlusIcon />Agregar</Button>
            </div>
            <PagedList list={list} label="Profesores" empty={<EmptyState icon={GraduationCapIcon} title={term ? 'Sin resultados' : 'Aún no hay profesores'} />}>
                {p => (
                    <li key={p.id} className="flex items-center gap-3 border-b px-4 py-3 lg:px-8">
                        <div className="min-w-0 flex-1">
                            <p className="font-medium">{p.full_name}{p.nickname && <span className="font-normal text-muted-foreground"> «{p.nickname}»</span>}{!p.is_approved && <span className="ml-2 rounded-md bg-secondary px-1.5 py-0.5 text-xs font-medium">Oculto</span>}</p>
                            <p className="truncate text-sm text-muted-foreground">{[p.career?.name, p.department].filter(Boolean).join(' · ') || 'Sin carrera'}</p>
                        </div>
                        <p className="flex shrink-0 items-center gap-1 text-sm tabular-nums">
                            {p.total_reviews > 0 ? <><StarIcon className="size-4 fill-rating text-rating" aria-hidden="true" /><span className="font-semibold">{Number(p.avg_rating).toFixed(1)}</span><span className="text-muted-foreground">({p.total_reviews})</span></> : <span className="text-muted-foreground">Sin reseñas</span>}
                        </p>
                        <Button variant="ghost" size="icon-lg" aria-label={`Editar a ${p.full_name}`} onClick={() => setEditing(p)}><PencilIcon /></Button>
                    </li>
                )}
            </PagedList>
            {editing && (
                <ProfessorSheet
                    title={current ? 'Editar profesor' : 'Agregar profesor'} submitLabel="Guardar" initial={current ? toForm(current) : undefined} onClose={() => setEditing(null)} onSubmit={save}
                    onDelete={current ? remove : undefined} reviews={current?.total_reviews}
                />
            )}
        </>
    );
}

function Requests() {
    const { session } = useAuth();
    const toast = useToast();
    const { refresh } = useOverview();
    const token = session?.access_token;
    const [approving, setApproving] = useState<Request | null>(null);
    const [saving, setSaving] = useState<string | null>(null);
    const list = usePagedList<Request>('/admin/professor-requests?status=pending', 'requests');

    const answer = async (request: Request, body: object) => {
        await api('/admin/professor-requests', { method: 'PATCH', token, body: JSON.stringify({ request_id: request.id, ...body }) });
        list.remove(request.id);
        refresh();
    };
    const reject = async (request: Request) => {
        setSaving(request.id);
        try {
            await answer(request, { status: 'rejected' });
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo guardar');
        } finally {
            setSaving(null);
        }
    };

    return (
        <>
            <PagedList list={list} label="Profesores pedidos" empty={<EmptyState icon={GraduationCapIcon} title="Nada pendiente" description="Aquí llegan los profesores que la comunidad pide agregar." />}>
                {request => (
                    <li key={request.id} className="border-b px-4 py-4 lg:px-8">
                        <p className="font-medium">{request.professor_name}{request.nickname && <span className="font-normal text-muted-foreground"> «{request.nickname}»</span>}</p>
                        <p className="text-sm text-muted-foreground">{[request.career?.name, request.department].filter(Boolean).join(' · ') || 'Sin carrera'}</p>
                        {request.reason && <p className="mt-2 max-w-2xl [overflow-wrap:anywhere]">{request.reason}</p>}
                        <p className="mt-1 text-sm text-muted-foreground">Lo pidió {request.requester?.full_name ?? 'alguien que ya no está'} · <time dateTime={request.created_at} title={fullDate(request.created_at)}>{timeAgo(request.created_at)}</time></p>
                        <div className="mt-3 flex gap-2">
                            <Button size="sm" onClick={() => setApproving(request)}>Revisar y agregar</Button>
                            <Button size="sm" variant="ghost" disabled={saving === request.id} onClick={() => reject(request)}>Rechazar</Button>
                        </div>
                    </li>
                )}
            </PagedList>
            {approving && (
                <ProfessorSheet
                    title="Agregar profesor" submitLabel="Agregar al catálogo" onClose={() => setApproving(null)}
                    initial={{ full_name: approving.professor_name, nickname: approving.nickname ?? '', career_id: approving.career_id ?? '', department: approving.department ?? '', email: '', is_approved: true }}
                    onSubmit={async form => { await answer(approving, { status: 'approved', ...form }); toast.success('Profesor agregado'); }}
                />
            )}
        </>
    );
}

function Nicknames() {
    const { session } = useAuth();
    const toast = useToast();
    const { refresh } = useOverview();
    const [saving, setSaving] = useState<string | null>(null);
    const list = usePagedList<Suggestion>('/admin/nickname-suggestions?status=pending', 'suggestions');

    const answer = async (suggestion: Suggestion, action: 'approve' | 'reject') => {
        setSaving(suggestion.id);
        try {
            await api('/admin/nickname-suggestions', { method: 'PATCH', token: session?.access_token, body: JSON.stringify({ id: suggestion.id, action }) });
            list.remove(suggestion.id);
            refresh();
            if (action === 'approve') toast.success('Apodo publicado');
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo guardar');
        } finally {
            setSaving(null);
        }
    };

    return (
        <PagedList list={list} label="Apodos sugeridos" empty={<EmptyState icon={GraduationCapIcon} title="Nada pendiente" description="Aquí llegan los apodos que la comunidad sugiere." />}>
            {s => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 lg:px-8">
                    <div className="min-w-0">
                        <p><span className="font-semibold">«{s.nickname}»</span> para {s.professor?.full_name}</p>
                        <p className="text-sm text-muted-foreground">{s.professor?.nickname && `Reemplaza «${s.professor.nickname}» · `}Lo sugirió {s.suggester?.full_name ?? 'alguien que ya no está'} · {timeAgo(s.created_at)}</p>
                    </div>
                    <div className="flex gap-2">
                        <Button size="sm" disabled={saving === s.id} onClick={() => answer(s, 'approve')}>Publicar</Button>
                        <Button size="sm" variant="ghost" disabled={saving === s.id} onClick={() => answer(s, 'reject')}>Rechazar</Button>
                    </div>
                </li>
            )}
        </PagedList>
    );
}
