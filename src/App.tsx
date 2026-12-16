import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';

import { AppLayout } from '@/components/layout/AppLayout';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider } from '@/context/AuthContext';
import { CmsProvider } from '@/context/CmsContext';
import { queryClient } from '@/lib/queryClient';
import LandingPage from '@/pages/LandingPage';
import LoginPage from '@/pages/LoginPage';
import NotFoundPage from '@/pages/NotFoundPage';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { RoleRoute } from '@/routes/RoleRoute';
import { APP_ROUTES } from '@/routes/routeConfig';

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
          <AuthProvider>
            <CmsProvider>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />

                <Route path="/portal" element={<ProtectedRoute />}>
                  <Route element={<AppLayout />}>
                    {APP_ROUTES.map(({ path, roles, component: Page }) => {
                      const element = (
                        <RoleRoute roles={roles}>
                          <Page />
                        </RoleRoute>
                      );
                      return path === '/portal' ? (
                        <Route key={path} index element={element} />
                      ) : (
                        <Route key={path} path={path} element={element} />
                      );
                    })}
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </CmsProvider>
          </AuthProvider>
          <Toaster richColors position="top-right" closeButton />
        </ThemeProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
