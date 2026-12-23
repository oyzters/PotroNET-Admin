import { useState, useEffect, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { ShieldIcon, CheckCircleIcon } from 'lucide-react';

export function ResetPasswordPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [loading, setLoading] = useState(false);
    const [verifying, setVerifying] = useState(true);
    const [error, setError] = useState('');
    const [done, setDone] = useState(false);
    const [sessionError, setSessionError] = useState('');

    useEffect(() => {
        const token = searchParams.get('token');
        if (!token) {
            setSessionError('Enlace inválido o expirado.');
            setVerifying(false);
            return;
        }

        supabase.auth.verifyOtp({ token_hash: token, type: 'recovery' })
            .then(({ error }) => {
                if (error) setSessionError('El enlace expiró o ya fue utilizado.');
            })
            .finally(() => setVerifying(false));
    }, [searchParams]);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');

        if (password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres'); return; }
        if (password !== confirm) { setError('Las contraseñas no coinciden'); return; }

        setLoading(true);
        const { error: updateError } = await supabase.auth.updateUser({ password });
        setLoading(false);

        if (updateError) { setError(updateError.message); return; }

        await supabase.auth.signOut();
        setDone(true);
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
                    <h1 className="text-2xl font-bold text-foreground">Nueva contraseña</h1>
                    <p className="mt-1 text-sm text-muted-foreground">PotroNET Admin</p>
                </div>

                <div className="rounded-2xl border border-border bg-card p-6">
                    {verifying ? (
                        <div className="flex justify-center py-8">
                            <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                        </div>
                    ) : sessionError ? (
                        <div className="flex flex-col items-center gap-4 py-2 text-center">
                            <p className="text-sm text-destructive">{sessionError}</p>
                            <Link to="/forgot-password" className="text-sm text-primary hover:underline">
                                Solicitar nuevo enlace
                            </Link>
                        </div>
                    ) : done ? (
                        <div className="flex flex-col items-center gap-4 py-2 text-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10">
                                <CheckCircleIcon className="h-6 w-6 text-green-500" />
                            </div>
                            <div>
                                <p className="font-semibold text-foreground">Contraseña actualizada</p>
                                <p className="mt-1 text-sm text-muted-foreground">Ya puedes iniciar sesión con tu nueva contraseña.</p>
                            </div>
                            <button
                                onClick={() => navigate('/login')}
                                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
                            >
                                Iniciar Sesión
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {error && (
                                <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                                    {error}
                                </div>
                            )}
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-foreground">Nueva contraseña</label>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    minLength={6}
                                    disabled={loading}
                                    placeholder="Mínimo 6 caracteres"
                                    className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-foreground">Confirmar contraseña</label>
                                <input
                                    type="password"
                                    value={confirm}
                                    onChange={(e) => setConfirm(e.target.value)}
                                    required
                                    disabled={loading}
                                    placeholder="Repite tu contraseña"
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
                                ) : 'Guardar nueva contraseña'}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
