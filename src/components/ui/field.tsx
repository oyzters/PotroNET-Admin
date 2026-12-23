import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const FieldGroup = ({ className, ...props }: ComponentProps<'div'>) => <div className={cn('flex flex-col gap-4', className)} {...props} />;
export const Field = ({ className, ...props }: ComponentProps<'div'>) => <div className={cn('flex flex-col gap-1.5', className)} {...props} />;
export const FieldLabel = ({ className, ...props }: ComponentProps<'label'>) => <label className={cn('text-sm font-medium', className)} {...props} />;
