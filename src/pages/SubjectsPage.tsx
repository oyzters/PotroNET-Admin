import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpenIcon, CloudOffIcon, PlusIcon } from 'lucide-react';
import { FormError } from '@/components/auth/fields';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { PageHeader } from '@/components/ui/PageHeader';
import { Sheet } from '@/components/ui/Sheet';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useCareers } from '@/hooks/useCareers';
import { api } from '@/lib/api';

interface Subject { id: string; name: string; semester: number; credits: number }

export function SubjectsPage() {
    const { session } = useAuth();
    const careers = useCareers();
    const token = session?.access_token;
    const [params, setParams] = useSearchParams();
    const careerId = params.get('career') ?? careers[0]?.id;
    const [loaded, setLoaded] = useState<{ careerId: string; subjects: Subject[] | null } | null>(null);
    const [editing, setEditing] = useState<Subject | { semester: number } | null>(null);

    const load = useCallback(() => {
        if (!careerId) return;
        let active = true;
        api<{ subjects: Subject[] }>(`/admin/subjects?career_id=${careerId}`, { token })
            .then(data => { if (active) setLoaded({ careerId, subjects: data.subjects }); })
            .catch(() => { if (active) setLoaded({ careerId, subjects: null }); });
        return () => { active = false; };
    }, [careerId, token]);
    useEffect(load, [load]);

    const current = loaded?.careerId === careerId ? loaded : null;
    const subjects = current?.subjects ?? [];
    const semesters = [...new Set(subjects.map(s => s.semester))].sort((a, b) => a - b);
    const credits = subjects.reduce((sum, s) => sum + s.credits, 0);

    return (
        <>
            <PageHeader title="Materias" description="El plan de cada carrera. Con él se arma el mapa curricular." />
            <div className="flex flex-wrap items-center gap-3 border-b px-4 pb-4 lg:px-8">
                <NativeSelect value={careerId ?? ''} onChange={e => setParams({ career: e.target.value }, { replace: true })} aria-label="Carrera" className="w-full sm:w-96">
                    {careers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </NativeSelect>
                <p className="flex-1 text-sm text-muted-foreground">{current?.subjects && `${subjects.length} ${subjects.length === 1 ? 'materia' : 'materias'}, ${credits} créditos`}</p>
                <Button onClick={() => setEditing({ semester: semesters.at(-1) ?? 1 })} disabled={!careerId}><PlusIcon />Agregar</Button>
            </div>

            {!current && <ListSkeleton count={6} />}
            {current && !current.subjects && <EmptyState icon={CloudOffIcon} title="No se pudo cargar" description="Revisa tu conexión." action={<Button variant="outline" onClick={() => load()}>Reintentar</Button>} />}
            {current?.subjects?.length === 0 && <EmptyState icon={BookOpenIcon} title="Sin materias" description="Mientras no tenga, el mapa curricular de esta carrera sale vacío." />}
            <div className="grid gap-x-8 gap-y-8 px-4 py-6 md:grid-cols-2 lg:px-8 xl:grid-cols-3">
                {semesters.map(semester => (
                    <section key={semester}>
                        <h2 className="font-display flex items-center justify-between border-b-2 border-foreground pb-2 text-lg">
                            Semestre {semester}
                            <Button variant="ghost" size="icon-sm" aria-label={`Agregar materia al semestre ${semester}`} onClick={() => setEditing({ semester })}><PlusIcon /></Button>
                        </h2>
                        <ul>
                            {subjects.filter(s => s.semester === semester).map(s => (
                                <li key={s.id} className="border-b">
                                    <button type="button" onClick={() => setEditing(s)} className="flex w-full items-baseline justify-between gap-3 px-1 py-2.5 text-left transition-colors hover:bg-accent">
                                        <span>{s.name}</span><span className="shrink-0 text-sm tabular-nums text-muted-foreground">{s.credits} cr.</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </div>
            {editing && careerId && <SubjectSheet subject={editing} careerId={careerId} onClose={() => setEditing(null)} onSaved={load} />}
        </>
    );
}

function SubjectSheet({ subject, careerId, onClose, onSaved }: { subject: Subject | { semester: number }; careerId: string; onClose: () => void; onSaved: () => void }) {
    const { session } = useAuth();
    const toast = useToast();
    const token = session?.access_token;
    const existing = 'id' in subject ? subject : null;
    const [name, setName] = useState(existing?.name ?? '');
    const [semester, setSemester] = useState(String(subject.semester));
    const [credits, setCredits] = useState(String(existing?.credits ?? 0));
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [confirming, setConfirming] = useState(false);

    const run = async (action: () => Promise<unknown>, done: string) => {
        setBusy(true);
        setError('');
        try {
            await action();
            toast.success(done);
            onSaved();
            onClose();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo guardar');
            setConfirming(false);
            setBusy(false);
        }
    };
    const submit = (e: FormEvent) => {
        e.preventDefault();
        void run(() => api('/admin/subjects', {
            method: existing ? 'PATCH' : 'POST', token,
            body: JSON.stringify({ ...(existing ? { id: existing.id } : { career_id: careerId }), name, semester: Number(semester), credits: Number(credits) }),
        }), existing ? 'Cambios guardados' : 'Materia agregada');
    };

    return (
        <>
            <Sheet
                open onOpenChange={open => { if (!open) onClose(); }} title={existing ? 'Editar materia' : 'Agregar materia'} size="sm" busy={busy}
                footer={(
                    <div className="flex justify-between gap-2">
                        {existing ? <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setConfirming(true)} disabled={busy}>Eliminar</Button> : <span />}
                        <Button type="submit" form="subject-form" disabled={busy || !name.trim()}>{busy ? <Spinner /> : 'Guardar'}</Button>
                    </div>
                )}
            >
                <form id="subject-form" onSubmit={submit} className="flex flex-col gap-4 p-4">
                    <FormError>{error}</FormError>
                    <Field><FieldLabel htmlFor="sb-name">Nombre</FieldLabel><Input id="sb-name" value={name} onChange={e => setName(e.target.value)} maxLength={120} required /></Field>
                    <div className="grid grid-cols-2 gap-3">
                        <Field><FieldLabel htmlFor="sb-sem">Semestre</FieldLabel><Input id="sb-sem" type="number" min={1} max={12} value={semester} onChange={e => setSemester(e.target.value)} required /></Field>
                        <Field><FieldLabel htmlFor="sb-cred">Créditos</FieldLabel><Input id="sb-cred" type="number" min={0} max={30} value={credits} onChange={e => setCredits(e.target.value)} required /></Field>
                    </div>
                </form>
            </Sheet>
            <ConfirmDialog open={confirming} onOpenChange={setConfirming} title="Eliminar materia" confirmLabel="Eliminar" busy={busy} onConfirm={() => run(() => api(`/admin/subjects?id=${existing!.id}`, { method: 'DELETE', token }), 'Materia eliminada')}>
                Quien ya la tenga marcada en su mapa pierde ese avance. Si solo cambió de nombre o de semestre, edítala.
            </ConfirmDialog>
        </>
    );
}
