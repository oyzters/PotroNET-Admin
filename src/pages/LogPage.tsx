import { useState } from 'react';
import { HistoryIcon } from 'lucide-react';
import { ACTIONS, ROLE_NAMES, type ModerationAction } from '@/components/moderation/actions';
import { MODERATION_CATEGORIES } from '@/components/moderation/categories';
import { EmptyState } from '@/components/ui/EmptyState';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { PagedList } from '@/components/ui/PagedList';
import { PageHeader } from '@/components/ui/PageHeader';
import { usePagedList } from '@/hooks/usePagedList';
import { fullDate, timeAgo } from '@/lib/time';

const FILTERS: [string, string][] = [
    ['delete_publication', 'Publicaciones retiradas'], ['delete_comment', 'Comentarios retirados'], ['delete_review', 'Reseñas retiradas'],
    ['resolve_report', 'Reportes atendidos'], ['dismiss_report', 'Reportes descartados'], ['warn_user', 'Advertencias'],
    ['ban_user', 'Suspensiones'], ['unban_user', 'Reactivaciones'], ['role_change', 'Cambios de rol'], ['delete_user', 'Cuentas eliminadas'], ['send_notice', 'Avisos'],
];

export function LogPage() {
    const [type, setType] = useState('');
    const list = usePagedList<ModerationAction>(`/moderation/log?limit=30${type ? `&action_type=${type}` : ''}`, 'actions');
    return (
        <>
            <PageHeader title="Bitácora" description="Quién hizo qué y cuándo. No se puede editar." />
            <div className="border-b px-4 pb-4 lg:px-8">
                <NativeSelect value={type} onChange={e => setType(e.target.value)} aria-label="Tipo de acción" className="sm:max-w-xs">
                    <option value="">Todas las acciones</option>
                    {FILTERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </NativeSelect>
            </div>
            <PagedList list={list} label="Acciones" empty={<EmptyState icon={HistoryIcon} title="Sin acciones" />}>
                {action => {
                    const category = action.category && action.category !== 'otro' && MODERATION_CATEGORIES.find(c => c.value === action.category)?.label;
                    return (
                        <li key={action.id} className="flex flex-wrap justify-between gap-x-6 border-b px-4 py-3 lg:px-8">
                            <div className="min-w-0 max-w-2xl">
                                <p>
                                    <span className="font-medium">{action.moderator?.full_name ?? 'Alguien que ya no está'}</span> {ACTIONS[action.action_type] ?? action.action_type}{' '}
                                    <span className="font-medium">{action.target_user?.full_name ?? action.meta?.full_name}</span>
                                    {action.meta?.new_role && ` a ${ROLE_NAMES[action.meta.new_role] ?? action.meta.new_role}`}
                                    {action.meta?.sent != null && ` (${action.meta.sent} ${action.meta.sent === 1 ? 'cuenta' : 'cuentas'})`}
                                </p>
                                {(category || action.reason) && <p className="mt-0.5 text-sm text-muted-foreground [overflow-wrap:anywhere]">{[category, action.reason].filter(Boolean).join(': ')}</p>}
                                {action.meta?.content_preview && <p className="mt-1 line-clamp-2 border-l-2 pl-3 text-sm [overflow-wrap:anywhere]">{action.meta.content_preview}</p>}
                            </div>
                            <time dateTime={action.created_at} title={fullDate(action.created_at)} className="text-sm text-muted-foreground">{timeAgo(action.created_at)}</time>
                        </li>
                    );
                }}
            </PagedList>
        </>
    );
}
