import { useState } from 'react';
import { LogOut, Menu } from 'lucide-react';
import { Outlet, useNavigate } from 'react-router-dom';

import { Sidebar } from '@/components/layout/Sidebar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useAuth } from '@/context/AuthContext';
import { ROLE_LABEL } from '@/lib/roles';
import { ModeToggle } from '../mode-toggle';

export function AppLayout() {
  const { session, role, logout } = useAuth();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  if (!session || !role) return null;

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      setLogoutDialogOpen(false);
      navigate('/login', {
        replace: true,
      });
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="bg-background text-foreground flex min-h-screen">
      <aside className="bg-background sticky top-0 hidden h-screen shrink-0 border-r md:block">
        <Sidebar role={role} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="bg-background/80 sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b px-4 backdrop-blur-xl md:px-6">
          <div className="flex items-center gap-3">
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden" aria-label="Buka menu">
                  <Menu />
                </Button>
              </SheetTrigger>

              <SheetContent side="left" className="w-auto gap-0 p-0 [&>button]:hidden">
                <SheetTitle className="sr-only">Menu navigasi</SheetTitle>
                <SheetDescription className="sr-only">Daftar menu portal pengelola</SheetDescription>

                <Sidebar role={role} onNavigate={() => setMenuOpen(false)} />
              </SheetContent>
            </Sheet>

            <span className="text-muted-foreground hidden items-center gap-2 font-mono text-xs md:inline-flex">
              <span className="bg-primary size-1.5 rounded-[2px]" aria-hidden="true" />
              portal-pengelola
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm leading-tight font-medium">{session.user.fullName}</p>
              <p className="text-muted-foreground font-mono text-xs">{session.user.email}</p>
            </div>

            <Badge variant="outline" className="font-mono text-xs font-normal">
              {ROLE_LABEL[role]}
            </Badge>

            <Separator orientation="vertical" className="hidden h-6 sm:block" />
            <ModeToggle />
            <Button variant="outline" size="sm" className="rounded-lg" onClick={() => setLogoutDialogOpen(true)}>
              <LogOut /> Keluar
            </Button>
          </div>
        </header>

        <main className="min-w-0 flex-1 overflow-x-hidden">
          <div className="w-full space-y-6">
            <Outlet />
          </div>
        </main>
      </div>

      <Dialog open={logoutDialogOpen} onOpenChange={(open) => !loggingOut && setLogoutDialogOpen(open)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Keluar dari Portal?</DialogTitle>
            <DialogDescription>
              Anda akan mengakhiri sesi saat ini dan perlu masuk kembali untuk mengakses portal pengelola.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={loggingOut}
              onClick={() => setLogoutDialogOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={loggingOut}
              onClick={() => void handleLogout()}
            >
              <LogOut className="size-4" />
              {loggingOut ? 'Keluar...' : 'Ya, Keluar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
