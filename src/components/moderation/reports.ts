export type ReportType = 'publication' | 'comment' | 'user' | 'review';

export interface Report {
    id: string;
    report_type: ReportType;
    target_id: string;
    reason: string;
    description: string | null;
    created_at: string;
    resolution_note: string | null;
    reporter: { id: string; full_name: string } | null;
    target: { text: string; media: { type: string; url: string }[]; author: { id: string; full_name: string } | null; path: string | null } | null;
}

export const REPORT_TYPES: Record<ReportType, string> = { publication: 'Publicación', comment: 'Comentario', user: 'Perfil', review: 'Reseña' };

const REMOVABLE = {
    publication: { path: 'publications', kind: 'publicación' },
    comment: { path: 'comments', kind: 'comentario' },
    review: { path: 'reviews', kind: 'reseña' },
} as const;

/** Lo que se puede retirar: su ruta en la API y cómo se nombra. Un perfil no se retira. */
export const removable = (type: ReportType) => type === 'user' ? null : REMOVABLE[type];
