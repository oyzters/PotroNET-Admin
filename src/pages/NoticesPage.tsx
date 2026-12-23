import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EMAIL_DOMAIN, toEmail } from '@/components/auth/email';
import { EmailField, FormError } from '@/components/auth/fields';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Field, FieldLabel } from '@/components/ui/field';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { PageHeader } from '@/components/ui/PageHeader';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useCareers } from '@/hooks/useCareers';
import { api } from '@/lib/api';
import { fullDate, timeAgo } from '@/lib/time';

type Target = 'global' | 'career' | 'user';
interface Notice { id: string; reason: string; created_at: string; meta: { target: Target; career_id?: string; sent: number }; moderator: { full_name: string } | null }

const TARGETS: { value: Target; label: string }[] = [{ value: 'global', label: 'Toda la comunidad' }, { value: 'career', label: 'Una carrera' }, { value: 'user', label: 'Una persona' }];
const MAX = 500;

export function NoticesPage() {
    const { session } = useAuth();
    const toast = useToast();
    const careers = useCareers();
    const token = session?.access_token;
    const [message, setMessage] = useState('');
    const [target, setTarget] = useState<Target>('global');
    const [careerId, setCareerId] = useState('');
    const [username, setUsername] = useState('');
    const [error, setError] = useState('');
    const [asking, setAsking] = useState(false);
    const [sending, setSending] = useState(false);
    const [notices, setNotices] = useState<Notice[] | 'failed' | null>(null);

    const loadNotices = useCallback(() => {
        api<{ notices: Notice[] }>('/admin/notifications', { token }).then(data => setNotices(data.notices)).catch(() => setNotices('failed'));
    }, [token]);
    useEffect(loadNotices, [loadNotices]);

    const careerName = (id?: string) => careers.find(c => c.id === id)?.name ?? 'una carrera';
    const review = (e: FormEvent) => {
        e.preventDefault();
        if (!message.trim()) return setError('Escribe el aviso.');
        if (target === 'career' && !careerId) return setError('Elige la carrera.');
        setError('');
        setAsking(true);
    };
    const send = async () => {
        setSending(true);
        try {
            const { sent } = await api<{ sent: number }>('/admin/notifications', {
                method: 'POST', token,
                body: JSON.stringify({ message: message.trim(), target_type: target, ...(target === 'career' && { career_id: careerId }), ...(target === 'user' && { user_email: toEmail(username) }) }),
            });
            toast.success(sent === 1 ? 'Aviso enviado a 1 cuenta' : `Aviso enviado a ${sent.toLocaleString('es-MX')} cuentas`);
            setMessage('');
            loadNotices();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo enviar');
        } finally {
            setSending(false);
            setAsking(false);
        }
    };

    return (
        <>
            <PageHeader title="Avisos" description="Llegan como notificación, push y correo, según lo que cada quien tenga activado." />
            <div className="grid gap-10 px-4 py-4 lg:grid-cols-2 lg:px-8">
                <form onSubmit={review} className="flex flex-col gap-5">
                    <FormError>{error}</FormError>
                    <Field>
                        <FieldLabel htmlFor="message">Aviso</FieldLabel>
                        <Textarea id="message" value={message} onChange={e => setMessage(e.target.value)} maxLength={MAX} rows={5} className="min-h-32" aria-describedby="message-count" />
                        <p id="message-count" className="text-right text-sm tabular-nums text-muted-foreground">{message.length} de {MAX}</p>
                    </Field>
                    <fieldset>
                        <legend className="mb-1.5 text-sm font-medium">¿A quién le llega?</legend>
                        <div className="divide-y overflow-hidden rounded-xl border">
                            {TARGETS.map(({ value, label }) => (
                                <label key={value} className="flex cursor-pointer items-center justify-between px-3 py-2.5 text-sm has-checked:bg-accent has-checked:font-medium">
                                    {label}<input type="radio" name="target" checked={target === value} onChange={() => setTarget(value)} className="size-4" />
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    {target === 'career' && (
                        <Field>
                            <FieldLabel htmlFor="career">Carrera</FieldLabel>
                            <NativeSelect id="career" value={careerId} onChange={e => setCareerId(e.target.value)}>
                                <option value="" disabled>Elige una</option>
                                {careers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </NativeSelect>
                        </Field>
                    )}
                    {target === 'user' && <EmailField value={username} onChange={setUsername} />}
                    <Button type="submit" size="lg" className="self-start">Enviar aviso</Button>
                </form>

                <section>
                    <h2 className="font-display border-b-2 border-foreground pb-2 text-xl">Enviados</h2>
                    {notices === null && <p className="py-4"><Spinner /></p>}
                    {notices === 'failed' && <p className="py-3 text-sm text-muted-foreground">No se pudo cargar. <button type="button" onClick={loadNotices} className="font-semibold text-primary hover:underline">Reintentar</button></p>}
                    {Array.isArray(notices) && (notices.length === 0 ? <p className="py-3 text-sm text-muted-foreground">Los avisos que mandes quedan aquí.</p> : (
                        <ul>
                            {notices.map(notice => (
                                <li key={notice.id} className="border-b py-3">
                                    <p className="whitespace-pre-line [overflow-wrap:anywhere]">{notice.reason}</p>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {notice.meta.target === 'career' ? careerName(notice.meta.career_id) : TARGETS.find(t => t.value === notice.meta.target)?.label}, {notice.meta.sent.toLocaleString('es-MX')} {notice.meta.sent === 1 ? 'cuenta' : 'cuentas'} · {notice.moderator?.full_name} · <time dateTime={notice.created_at} title={fullDate(notice.created_at)}>{timeAgo(notice.created_at)}</time>
                                    </p>
                                </li>
                            ))}
                        </ul>
                    ))}
                </section>
            </div>
            <ConfirmDialog open={asking} onOpenChange={setAsking} title="¿Enviar este aviso?" confirmLabel="Enviar" destructive={false} busy={sending} onConfirm={send}>
                <p>
                    {target === 'global' && 'Le llegará a todas las cuentas activas.'}
                    {target === 'career' && `Le llegará a todas las cuentas de ${careerName(careerId)}.`}
                    {target === 'user' && `Le llegará a ${username}${EMAIL_DOMAIN}.`}
                    {' '}No se puede deshacer.
                </p>
                <blockquote className="mt-3 whitespace-pre-line rounded-lg bg-muted p-3 text-foreground [overflow-wrap:anywhere]">{message.trim()}</blockquote>
            </ConfirmDialog>
        </>
    );
}
