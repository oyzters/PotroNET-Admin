import { useState } from 'react';
import { FileTextIcon, FlagIcon } from 'lucide-react';
import type { ModerationCategory } from '@/components/moderation/categories';
import { ModerationModal } from '@/components/moderation/ModerationModal';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PagedList } from '@/components/ui/PagedList';
import { PageHeader } from '@/components/ui/PageHeader';
import { SearchField } from '@/components/ui/SearchField';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useDebounced } from '@/hooks/useDebounced';
import { useOverview } from '@/hooks/useOverview';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';
import { APP_URL } from '@/lib/app';
import { fullDate, timeAgo } from '@/lib/time';

interface Publication {
    id: string;
    content: string;
    media: { type: string; url: string }[] | null;
    created_at: string;
    author: { id: string; full_name: string; avatar_url: string | null; email: string } | null;
    reports: [{ count: number }];
}

export function PublicationsPage() {
    const { session } = useAuth();
    const toast = useToast();
    const { refresh } = useOverview();
    const [search, setSearch] = useState('');
    const term = useDebounced(search.trim());
    const [removing, setRemoving] = useState<Publication | null>(null);
    const list = usePagedList<Publication>(`/admin/publications?limit=20${term ? `&search=${encodeURIComponent(term)}` : ''}`, 'publications');

    const remove = async (category: ModerationCategory, reason: string) => {
        await api(`/moderation/publications/${removing!.id}/remove`, { method: 'POST', token: session?.access_token, body: JSON.stringify({ category, reason }) });
        list.remove(removing!.id);
        refresh();
        toast.success('Publicación retirada');
    };

    return (
        <>
            <PageHeader title="Publicaciones" description="Lo más reciente primero." />
            <div className="border-b px-4 pb-4 lg:px-8"><SearchField value={search} onChange={setSearch} label="Buscar en el texto" /></div>
            <PagedList list={list} label="Publicaciones" empty={<EmptyState icon={FileTextIcon} title={term ? 'Sin resultados' : 'Aún no hay publicaciones'} />}>
                {post => {
                    const reports = post.reports[0].count;
                    const files = post.media ?? [];
                    const photo = files.find(m => m.type === 'image');
                    return (
                        <li key={post.id} className="flex gap-3 border-b px-4 py-4 lg:px-8">
                            <Avatar name={post.author?.full_name} url={post.author?.avatar_url} />
                            <div className="min-w-0 flex-1">
                                <p className="flex flex-wrap items-baseline gap-x-2">
                                    <span className="font-semibold">{post.author?.full_name}</span>
                                    <a href={`${APP_URL}/post/${post.id}`} target="_blank" rel="noreferrer" className="text-sm text-muted-foreground hover:underline"><time dateTime={post.created_at} title={fullDate(post.created_at)}>{timeAgo(post.created_at)}</time></a>
                                    {reports > 0 && <span className="inline-flex items-center gap-1 text-sm font-medium text-destructive"><FlagIcon className="size-3.5" aria-hidden="true" />{reports} {reports === 1 ? 'reporte' : 'reportes'}</span>}
                                </p>
                                <p className="mt-1 line-clamp-5 max-w-2xl whitespace-pre-line [overflow-wrap:anywhere]">{post.content || <span className="text-muted-foreground">Sin texto</span>}</p>
                                {photo && <img src={photo.url} alt="" loading="lazy" className="mt-2 h-28 rounded-lg object-cover" />}
                                {files.length > (photo ? 1 : 0) && <p className="mt-1 text-sm text-muted-foreground">{files.length} {files.length === 1 ? 'archivo' : 'archivos'}</p>}
                            </div>
                            <Button size="sm" variant="outline" aria-label={`Retirar la publicación de ${post.author?.full_name}`} onClick={() => setRemoving(post)}>Retirar</Button>
                        </li>
                    );
                }}
            </PagedList>
            {removing && <ModerationModal isOpen onClose={() => setRemoving(null)} onConfirm={remove} contentPreview={removing.content} authorName={removing.author?.full_name ?? 'La persona'} />}
        </>
    );
}
