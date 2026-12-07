import { Navigate, useLocation } from "react-router-dom";

import { LoginForm } from "@/components/login-form";
import { useAuth } from "@/context/AuthContext";

interface LocationState {
  from?: { pathname?: string; search?: string };
}

function resolvePortalRedirect(from?: { pathname?: string; search?: string }): string {
  const pathname = from?.pathname;
  if (!pathname || pathname === "/" || pathname === "/login") {
    return "/portal";
  }
  if (!pathname.startsWith("/portal")) {
    return "/portal";
  }
  return `${pathname}${from?.search ?? ""}`;
}

export default function LoginPage() {
  const { session } = useAuth();
  const location = useLocation();

  const from = (location.state as LocationState | null)?.from;
  const redirectTo = resolvePortalRedirect(from);

  // Sudah login: tidak perlu melihat halaman login lagi.
  if (session) return <Navigate to={redirectTo} replace />;

  return (
    <div className="relative flex min-h-svh w-full flex-col items-center justify-center overflow-hidden bg-muted/30 p-6 md:p-10">
      <div className="relative z-10 w-full max-w-sm md:max-w-4xl">
        <LoginForm redirectTo={redirectTo} />
      </div>
    </div>
  );
}