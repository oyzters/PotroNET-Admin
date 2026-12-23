import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '@/components/AdminLayout';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { AccountsPage } from '@/pages/AccountsPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { LogPage } from '@/pages/LogPage';
import { NoticesPage } from '@/pages/NoticesPage';
import { ProfessorsPage } from '@/pages/ProfessorsPage';
import { PublicationsPage } from '@/pages/PublicationsPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { SubjectsPage } from '@/pages/SubjectsPage';

export default function App() {
    return (
        <BrowserRouter>
            <ThemeProvider>
                <AuthProvider>
                    <ToastProvider>
                        <Routes>
                            <Route path="/login" element={<LoginPage />} />
                            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                            <Route path="/reset-password" element={<ResetPasswordPage />} />
                            <Route element={<AdminLayout />}>
                                <Route path="/" element={<HomePage />} />
                                <Route path="/reports" element={<ReportsPage />} />
                                <Route path="/publications" element={<PublicationsPage />} />
                                <Route path="/users" element={<AccountsPage />} />
                                <Route path="/professors" element={<ProfessorsPage />} />
                                <Route path="/subjects" element={<SubjectsPage />} />
                                <Route path="/notifications" element={<NoticesPage />} />
                                <Route path="/moderation-log" element={<LogPage />} />
                            </Route>
                            <Route path="*" element={<Navigate to="/" replace />} />
                        </Routes>
                    </ToastProvider>
                </AuthProvider>
            </ThemeProvider>
        </BrowserRouter>
    );
}
