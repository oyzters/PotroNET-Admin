import { useState, type ReactNode } from 'react';
import { CheckIcon, EyeIcon, EyeOffIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PASSWORD_RULES } from '@/lib/password';
import { cn } from '@/lib/utils';
import { EMAIL_DOMAIN } from './email';

export function FormError({ children }: { children?: ReactNode }) {
    if (!children) return null;
    return <p role="alert" className="border-l-4 border-destructive bg-destructive/10 px-3 py-2.5 text-sm">{children}</p>;
}

/** Solo se escribe la parte de antes de la arroba; si se pega el correo completo, se recorta. */
export function EmailField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    return (
        <Field className="gap-2">
            <FieldLabel htmlFor="email">Correo institucional</FieldLabel>
            <div className="flex h-11 items-center rounded-lg border border-input bg-background transition-[color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
                <input
                    id="email"
                    name="username"
                    value={value}
                    onChange={e => onChange(e.target.value.replace(/\s/g, '').split('@')[0].toLowerCase())}
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-describedby="email-domain"
                    placeholder="nombre.apellido"
                    required
                    className="h-full min-w-0 flex-1 bg-transparent pl-3 text-base outline-none placeholder:text-muted-foreground"
                />
                <span id="email-domain" className="shrink-0 pl-1 pr-3 text-sm text-muted-foreground">{EMAIL_DOMAIN}</span>
            </div>
        </Field>
    );
}

interface PasswordFieldProps {
    value: string;
    onChange: (value: string) => void;
    label?: string;
    /** Contraseña nueva: muestra las reglas y le avisa al gestor de contraseñas. */
    isNew?: boolean;
    action?: ReactNode;
}

export function PasswordField({ value, onChange, label = 'Contraseña', isNew, action }: PasswordFieldProps) {
    const [visible, setVisible] = useState(false);
    return (
        <Field className="gap-2">
            <div className="flex items-center justify-between">
                <FieldLabel htmlFor="password">{label}</FieldLabel>
                {action}
            </div>
            <div className="relative">
                <Input
                    id="password"
                    name="password"
                    type={visible ? 'text' : 'password'}
                    value={value}
                    onChange={e => onChange(e.target.value)}
                    autoComplete={isNew ? 'new-password' : 'current-password'}
                    aria-describedby={isNew ? 'password-rules' : undefined}
                    required
                    className="h-11 pr-11 md:text-base"
                />
                <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1" onClick={() => setVisible(v => !v)} aria-pressed={visible} aria-label="Mostrar contraseña">
                    {visible ? <EyeOffIcon /> : <EyeIcon />}
                </Button>
            </div>
            {isNew && (
                <ul id="password-rules" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {PASSWORD_RULES.map(rule => {
                        const ok = rule.ok(value);
                        return (
                            <li key={rule.label} className={cn('flex items-center gap-1.5', ok ? 'text-foreground' : 'text-muted-foreground')}>
                                {/* El nodo del trazo se llena al cumplirse */}
                                <span className={cn('flex size-4 items-center justify-center rounded-full border-2', ok ? 'border-primary bg-primary text-primary-foreground' : 'border-input')}>
                                    {ok && <CheckIcon className="size-3" strokeWidth={3.5} aria-hidden="true" />}
                                </span>
                                {rule.label}
                                {ok && <span className="sr-only">, listo</span>}
                            </li>
                        );
                    })}
                </ul>
            )}
        </Field>
    );
}
