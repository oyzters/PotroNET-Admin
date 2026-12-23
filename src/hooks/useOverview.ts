import { useOutletContext } from 'react-router-dom';

export interface Stats {
    totalUsers: number;
    totalPublications: number;
    totalCareers: number;
    totalProfessors: number;
    totalTutoring: number;
    totalResources: number;
    totalComments: number;
    totalMessages: number;
    totalSubjects: number;
    pendingReports: number;
    pendingProfessorRequests: number;
    pendingNicknames: number;
    bannedUsers: number;
    activeWarnings: number;
    newUsersThisWeek: number;
    newPublicationsThisWeek: number;
    newCommentsThisWeek: number;
    newMessagesThisWeek: number;
    usersByRole: { user: number; admin: number; sudo: number };
}

export interface Overview {
    stats: Stats | null;
    failed: boolean;
    /** Vuelve a contar: se llama después de atender algo. */
    refresh: () => void;
}

/** Las cifras del panel, compartidas por el menú y las pantallas. */
export const useOverview = () => useOutletContext<Overview>();
