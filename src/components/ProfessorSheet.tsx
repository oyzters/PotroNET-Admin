import { useState, type FormEvent } from 'react';
import { FormError } from '@/components/auth/fields';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { useCareers } from '@/hooks/useCareers';

export interface ProfessorForm { full_name: string; nickname: string; career_id: string; department: string; email: string; is_approved: boolean }
const EMPTY: ProfessorForm = { full_name: '', nickname: '', career_id: '', department: '', email: '', is_approved: true };

interface ProfessorSheetProps {
    title: string;
    submitLabel: string;
    initial?: ProfessorForm;
    onClose: () => void;
    onSubmit: (form: ProfessorForm) => Promise<void>;
    onDelete?: () => Promise<void>;
    /** Cuántas reseñas se perderían al eliminarlo. */
    reviews?: number;
}

export function ProfessorSheet({ title, submitLabel, initial = EMPTY, onClose, onSubmit, onDelete, reviews = 0 }: ProfessorSheetProps) {
    const careers = useCareers();
    const [form, setForm] = useState(initial);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [confirming, setConfirming] = useState(false);
    const set = (change: Partial<ProfessorForm>) => setForm(prev => ({ ...prev, ...change }));

    const run = async (action: () => Promise<void>) => {
        setBusy(true);
        setError('');
        try {
            await action();
            onClose();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo guardar');
            setConfirming(false);
            setBusy(false);
        }
    };
    const submit = (e: FormEvent) => { e.preventDefault(); void run(() => onSubmit(form)); };

    return (
        <>
            <Sheet
                open onOpenChange={open => { if (!open) onClose(); }} title={title} busy={busy}
                footer={(
                    <div className="flex justify-between gap-2">
                        {onDelete ? <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setConfirming(true)} disabled={busy}>Eliminar</Button> : <span />}
                        <Button type="submit" form="professor-form" disabled={busy || !form.full_name.trim()}>{busy ? <Spinner /> : submitLabel}</Button>
                    </div>
                )}
            >
                <form id="professor-form" onSubmit={submit} className="flex flex-col gap-4 p-4">
                    <FormError>{error}</FormError>
                    <Field><FieldLabel htmlFor="pf-name">Nombre completo</FieldLabel><Input id="pf-name" value={form.full_name} onChange={e => set({ full_name: e.target.value })} maxLength={120} required /></Field>
                    <Field><FieldLabel htmlFor="pf-nick">Apodo (opcional)</FieldLabel><Input id="pf-nick" value={form.nickname} onChange={e => set({ nickname: e.target.value })} maxLength={40} /></Field>
                    <Field>
                        <FieldLabel htmlFor="pf-career">Carrera</FieldLabel>
                        <NativeSelect id="pf-career" value={form.career_id} onChange={e => set({ career_id: e.target.value })}>
                            <option value="">Sin carrera</option>
                            {careers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </NativeSelect>
                    </Field>
                    <Field><FieldLabel htmlFor="pf-dept">Departamento (opcional)</FieldLabel><Input id="pf-dept" value={form.department} onChange={e => set({ department: e.target.value })} maxLength={120} /></Field>
                    <Field><FieldLabel htmlFor="pf-email">Correo (opcional)</FieldLabel><Input id="pf-email" type="email" value={form.email} onChange={e => set({ email: e.target.value })} maxLength={120} /></Field>
                    <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" checked={form.is_approved} onChange={e => set({ is_approved: e.target.checked })} className="size-4" />Visible en PotroNET</label>
                </form>
            </Sheet>
            {onDelete && (
                <ConfirmDialog open={confirming} onOpenChange={setConfirming} title="Eliminar profesor" confirmLabel="Eliminar" busy={busy} onConfirm={() => run(onDelete)}>
                    {reviews > 0 ? `${reviews === 1 ? 'Se borra también su reseña' : `Se borran también sus ${reviews} reseñas`}. Si solo quieres que no aparezca, desmarca «Visible en PotroNET».` : `${initial.full_name} saldrá del catálogo.`}
                </ConfirmDialog>
            )}
        </>
    );
}
