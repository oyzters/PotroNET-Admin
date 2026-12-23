import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ShieldIcon, MailIcon, CheckCircleIcon, ArrowLeftIcon } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || '/api';

export function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/auth/forgot-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email,
                    redirect_to: window.location.origin + '/reset-password',
                }),
            });
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || 'Error al enviar el correo');
            }
            setSent(true);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error al enviar el correo');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-background p-4">
            <div className="absolute inset-0 -z-10">
                <div className="absolute left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/5 blur-3xl" />
            </div>

            <div className="w-full max-w-sm">
                <div className="mb-8 text-center">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 shadow-lg shadow-primary/10">
                        <ShieldIcon className="h-7 w-7 text-primary" />
                    </div>
                    <h1 className="text-2xl font-bold text-foreground">Recuperar contraseña</h1>
                    <p className="mt-1 text-sm text-muted-foreground">PotroNET Admin</p>
                </div>

                <div className="rounded-2xl border border-border bg-card p-6">
                    {sent ? (
                        <div className="flex flex-col items-center gap-4 py-2 text-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10">
                                <CheckCircleIcon className="h-6 w-6 text-green-500" />
                            </div>
                            <div>
                                <p className="font-semibold text-foreground">Correo enviado</p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Si <span className="font-medium">{email}</span> está registrado,
                                    recibirás instrucciones para recuperar tu contraseña.
                                </p>
                            </div>
                            <Link
                                to="/login"
                                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                            >
                                <ArrowLeftIcon className="h-3 w-3" />
                                Volver al inicio de sesión
                            </Link>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {error && (
                                <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                                    {error}
                                </div>
                            )}
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-foreground">Correo</label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    disabled={loading}
                                    placeholder="admin@potros.itson.edu.mx"
                                    className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
                            >
                                {loading ? (
                                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                                ) : (
                                    <>
                                        <MailIcon className="h-4 w-4" />
                                        Enviar enlace
                                    </>
                                )}
                            </button>
                            <Link
                                to="/login"
                                className="flex items-center justify-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                            >
                                <ArrowLeftIcon className="h-3 w-3" />
                                Volver
                            </Link>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
