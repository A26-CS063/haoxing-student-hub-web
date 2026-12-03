import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AppLayout } from "@/components/layout/AppLayout";
import { AuthProvider } from "@/context/AuthContext";
import { CmsProvider } from "@/context/CmsContext";
import LandingPage from "@/pages/LandingPage";
import LoginPage from "@/pages/LoginPage";
import NotFoundPage from "@/pages/NotFoundPage";
import { ProtectedRoute } from "@/routes/ProtectedRoute";
import { RoleRoute } from "@/routes/RoleRoute";
import { APP_ROUTES } from "@/routes/routeConfig";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CmsProvider>
          <Routes>
            {/* Publik: semua pengunjung */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />

            {/* Portal: hanya pengguna terdaftar (admin dan pemilik) */}
            <Route path="/portal" element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                {APP_ROUTES.map(({ path, roles, component: Page }) => {
                  const element = (
                    <RoleRoute roles={roles}>
                      <Page />
                    </RoleRoute>
                  );
                  return path === "/portal" ? (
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
    </BrowserRouter>
  );
}