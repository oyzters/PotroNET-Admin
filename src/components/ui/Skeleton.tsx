import { cn } from '@/lib/utils';

export function Skeleton({ className = '' }: { className?: string }) {
    return <div className={cn('skeleton rounded-md', className)} aria-hidden="true" />;
}

export function ListSkeleton({ count = 5 }: { count?: number }) {
    return (
        <>
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 border-b px-4 py-3 lg:px-8">
                    <Skeleton className="size-10 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-3.5 w-32" />
                        <Skeleton className="h-3 w-20" />
                    </div>
                </div>
            ))}
        </>
    );
}
