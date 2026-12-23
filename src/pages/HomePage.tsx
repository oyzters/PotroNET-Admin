import { Link } from 'react-router-dom';
import { ArrowRightIcon, CloudOffIcon } from 'lucide-react';
import { Traces } from '@/components/brand/Traces';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useOverview, type Stats } from '@/hooks/useOverview';

const number = (value: number) => value.toLocaleString('es-MX');

export function HomePage() {
    const { profile } = useAuth();
    const { stats, failed, refresh } = useOverview();
    if (!stats && failed) return <EmptyState icon={CloudOffIcon} title="No se pudo cargar" description="Revisa tu conexión." action={<Button variant="outline" onClick={refresh}>Reintentar</Button>} />;

    const pending = stats && [
        { to: '/reports', value: stats.pendingReports, one: 'reporte', many: 'reportes' },
        { to: '/professors?tab=requests', value: stats.pendingProfessorRequests, one: 'profesor pedido', many: 'profesores pedidos' },
        { to: '/professors?tab=nicknames', value: stats.pendingNicknames, one: 'apodo sugerido', many: 'apodos sugeridos' },
    ];
    const total = pending?.reduce((sum, item) => sum + item.value, 0);

    return (
        <div className="space-y-10 p-4 lg:p-8">
            <section className="corner-cut-lg relative overflow-hidden bg-cobalt p-5 text-white lg:p-8" aria-label="Por atender">
                <Traces seed="panel" height={260} className="text-cobalt-line/50" />
                <div className="relative">
                    <p>Hola, {profile?.full_name.split(' ')[0]}</p>
                    <h1 className="font-display mt-1 text-3xl text-balance lg:text-4xl">{total === undefined ? 'Contando pendientes' : total === 0 ? 'Todo está al día' : 'Esto te espera'}</h1>
                    <ul className="mt-6 grid min-h-24 gap-x-6 sm:grid-cols-3">
                        {pending?.map(({ to, value, one, many }) => (
                            <li key={to}>
                                <Link to={to} className="group flex items-center gap-4 border-t border-white/40 py-3 focus-visible:outline-white sm:block">
                                    <span className="font-display block min-w-12 text-4xl tabular-nums lg:text-5xl">{number(value)}</span>
                                    <span className="flex flex-1 items-center justify-between gap-2 group-hover:underline sm:mt-1">{value === 1 ? one : many}<ArrowRightIcon className="size-4 shrink-0" aria-hidden="true" /></span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>
            {stats ? <Figures stats={stats} /> : <Skeleton className="h-64 rounded-xl" />}
        </div>
    );
}

function Figures({ stats }: { stats: Stats }) {
    const week = [
        { label: 'cuentas', added: stats.newUsersThisWeek, total: stats.totalUsers },
        { label: 'publicaciones', added: stats.newPublicationsThisWeek, total: stats.totalPublications },
        { label: 'comentarios', added: stats.newCommentsThisWeek, total: stats.totalComments },
        { label: 'mensajes', added: stats.newMessagesThisWeek, total: stats.totalMessages },
    ];
    const groups = [
        { title: 'Comunidad', rows: [['Estudiantes', stats.usersByRole.user], ['Moderación', stats.usersByRole.admin], ['Administración', stats.usersByRole.sudo], ['Cuentas suspendidas', stats.bannedUsers], ['Advertencias enviadas', stats.activeWarnings]] },
        { title: 'Escuela', rows: [['Carreras', stats.totalCareers], ['Materias', stats.totalSubjects], ['Profesores', stats.totalProfessors], ['Tutorías abiertas', stats.totalTutoring], ['Recursos', stats.totalResources]] },
    ] as const;
    return (
        <>
            <section>
                <h2 className="font-display text-xl">Últimos 7 días</h2>
                <dl className="mt-4 grid grid-cols-2 gap-6 lg:grid-cols-4">
                    {week.map(({ label, added, total }) => (
                        <div key={label} className="flex flex-col-reverse justify-end">
                            <dt className="text-sm text-muted-foreground"><span className="block font-medium text-foreground">{label}</span>{number(total)} en total</dt>
                            <dd className="font-display text-4xl tabular-nums">{added > 0 && '+'}{number(added)}</dd>
                        </div>
                    ))}
                </dl>
            </section>
            <div className="grid gap-10 md:grid-cols-2">
                {groups.map(({ title, rows }) => (
                    <section key={title}>
                        <h2 className="font-display border-b-2 border-foreground pb-2 text-xl">{title}</h2>
                        <dl>{rows.map(([label, value]) => <div key={label} className="flex justify-between border-b py-2.5"><dt>{label}</dt><dd className="font-semibold tabular-nums">{number(value)}</dd></div>)}</dl>
                    </section>
                ))}
            </div>
        </>
    );
}
