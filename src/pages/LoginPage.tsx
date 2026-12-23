import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AuthLayout, authLink } from '@/components/auth/AuthLayout';
import { toEmail } from '@/components/auth/email';
import { EmailField, FormError, PasswordField } from '@/components/auth/fields';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';

export function LoginPage() {
    const { session, signIn } = useAuth();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    if (session) return <Navigate to="/" replace />;

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await signIn(toEmail(username), password);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'No se pudo iniciar sesión';
            setError(message === 'EMAIL_NOT_VERIFIED' ? 'Falta confirmar tu correo. Hazlo desde PotroNET y vuelve a entrar.' : message);
            setLoading(false);
        }
    };

    return (
        <AuthLayout title="Entra al panel" description="Solo para cuentas de Administración.">
            <form onSubmit={submit}>
                <FieldGroup className="gap-5">
                    <FormError>{error}</FormError>
                    <EmailField value={username} onChange={setUsername} />
                    <PasswordField value={password} onChange={setPassword} action={<Link to="/forgot-password" className={`${authLink} text-sm`}>¿La olvidaste?</Link>} />
                    <Button type="submit" size="lg" disabled={loading || !username || !password}>{loading ? <Spinner label="Entrando" /> : 'Entrar'}</Button>
                </FieldGroup>
            </form>
        </AuthLayout>
    );
}
