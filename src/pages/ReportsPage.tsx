import { useState } from 'react';
import { CircleCheckIcon } from 'lucide-react';
import type { ModerationCategory } from '@/components/moderation/categories';
import { ModerationModal } from '@/components/moderation/ModerationModal';
import { removable, REPORT_TYPES, type Report } from '@/components/moderation/reports';
import { WarnUserModal } from '@/components/moderation/WarnUserModal';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PagedList } from '@/components/ui/PagedList';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useOverview } from '@/hooks/useOverview';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';
import { APP_URL } from '@/lib/app';
import { fullDate, timeAgo } from '@/lib/time';

const EMPTY = { pending: 'Todo revisado', resolved: 'Aún no hay reportes atendidos', dismissed: 'Aún no hay reportes descartados' };
type Status = keyof typeof EMPTY;

export function ReportsPage() {
    const { session } = useAuth();
    const toast = useToast();
    const { stats, refresh } = useOverview();
    const token = session?.access_token;
    const [status, setStatus] = useState<Status>('pending');
    const [acting, setActing] = useState<{ kind: 'remove' | 'warn'; report: Report } | null>(null);
    const [saving, setSaving] = useState<string | null>(null);
    const list = usePagedList<Report>(`/moderation/reports?status=${status}`, 'reports');

    const resolve = async (report: Report, next: 'resolved' | 'dismissed') => {
        setSaving(report.id);
        try {
            await api(`/moderation/reports/${report.id}`, { method: 'PATCH', token, body: JSON.stringify({ status: next }) });
            list.remove(report.id);
            refresh();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'No se pudo guardar');
        } finally {
            setSaving(null);
        }
    };
    const remove = async (category: ModerationCategory, reason: string) => {
        const { report } = acting!;
        await api(`/moderation/${removable(report.report_type)!.path}/${report.target_id}/remove`, { method: 'POST', token, body: JSON.stringify({ category, reason }) });
        // La API ya atendió todos los reportes sobre lo mismo
        list.reload();
        refresh();
        toast.success('Contenido retirado');
    };
    const warn = async (category: ModerationCategory, message: string) => {
        const { report } = acting!;
        await api(`/moderation/users/${report.target!.author!.id}/warn`, { method: 'POST', token, body: JSON.stringify({ category, message }) });
        toast.success('Advertencia enviada');
        await resolve(report, 'resolved');
    };

    return (
        <>
            <PageHeader title="Reportes" description="Lo que la comunidad marcó como un problema." />
            <Tabs label="Estado de los reportes" value={status} onChange={setStatus} tabs={[
                { id: 'pending', label: 'Por revisar', count: stats?.pendingReports },
                { id: 'resolved', label: 'Atendidos' },
                { id: 'dismissed', label: 'Descartados' },
            ]} />
            <div role="tabpanel" id={`panel-${status}`} aria-labelledby={`tab-${status}`}>
                <PagedList list={list} label="Reportes" empty={<EmptyState icon={CircleCheckIcon} title={EMPTY[status]} />}>
                    {report => (
                        <li key={report.id} className="border-b px-4 py-5 lg:px-8">
                            <p className="font-semibold">{report.reason}</p>
                            <p className="text-sm text-muted-foreground">
                                {REPORT_TYPES[report.report_type]}{report.reporter && ` · reportó ${report.reporter.full_name}`} · <time dateTime={report.created_at} title={fullDate(report.created_at)}>{timeAgo(report.created_at)}</time>
                            </p>
                            {report.description && <p className="mt-2 [overflow-wrap:anywhere]">{report.description}</p>}
                            <Target target={report.target} />
                            {status === 'pending' ? (
                                <div className="mt-3 flex flex-wrap gap-1.5 *:px-3">
                                    {report.target && removable(report.report_type) && <Button size="sm" variant="destructive" onClick={() => setActing({ kind: 'remove', report })}>Retirar</Button>}
                                    {report.target?.author && <Button size="sm" variant="outline" onClick={() => setActing({ kind: 'warn', report })}>Advertir</Button>}
                                    <Button size="sm" variant="outline" disabled={saving === report.id} onClick={() => resolve(report, 'resolved')}>Atendido</Button>
                                    <Button size="sm" variant="ghost" disabled={saving === report.id} onClick={() => resolve(report, 'dismissed')}>Descartar</Button>
                                </div>
                            ) : report.resolution_note && <p className="mt-2 text-sm text-muted-foreground">{report.resolution_note}</p>}
                        </li>
                    )}
                </PagedList>
            </div>
            {acting?.kind === 'remove' && <ModerationModal isOpen onClose={() => setActing(null)} onConfirm={remove} kind={removable(acting.report.report_type)!.kind} contentPreview={acting.report.target?.text ?? ''} authorName={acting.report.target?.author?.full_name ?? 'Quien la escribió'} />}
            {acting?.kind === 'warn' && <WarnUserModal isOpen onClose={() => setActing(null)} onConfirm={warn} userName={acting.report.target?.author?.full_name ?? ''} />}
        </>
    );
}

function Target({ target }: { target: Report['target'] }) {
    if (!target) return <p className="mt-3 max-w-2xl rounded-xl bg-muted p-3 text-sm text-muted-foreground">Lo que se reportó ya no existe.</p>;
    const photo = target.media.find(m => m.type === 'image');
    return (
        <a href={APP_URL + (target.path ?? '')} target="_blank" rel="noreferrer" className="mt-3 flex max-w-2xl gap-3 rounded-xl border p-3 transition-colors hover:bg-accent">
            {photo && <img src={photo.url} alt="" className="size-16 shrink-0 rounded-lg object-cover" />}
            <span className="min-w-0">
                {target.author && <span className="block font-medium">{target.author.full_name}</span>}
                <span className="line-clamp-4 text-sm [overflow-wrap:anywhere]">{target.text || (target.media.length ? 'Sin texto, solo archivos' : 'Sin texto')}</span>
            </span>
        </a>
    );
}
