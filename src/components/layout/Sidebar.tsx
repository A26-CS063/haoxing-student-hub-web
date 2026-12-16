import { useMemo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ExternalLink, LayoutDashboard, PanelLeftClose, PanelLeftOpen } from 'lucide-react';

import logoHaoxing from '@/assets/logo-haoxing.png';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { NAV_GROUP_ORDER, routesForRole, type AppRoute, type NavGroup } from '@/routes/routeConfig';
import type { Role } from '@/types/auth.type';

const ANALYTICS_DASHBOARD_URL = 'https://dashboard-haoxing-mandarin-center.streamlit.app/';

interface SidebarProps {
  role: Role;
  onNavigate?: () => void;
}

export function Sidebar({ role, onNavigate }: SidebarProps) {
  const items = useMemo(() => routesForRole(role), [role]);
  const [isOpen, setIsOpen] = useState(true);

  const groupedItems = useMemo(() => {
    const map = new Map<NavGroup, AppRoute[]>();

    for (const item of items) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }

    return NAV_GROUP_ORDER.filter((group) => (map.get(group)?.length ?? 0) > 0).map((title) => ({
      title,
      items: map.get(title) ?? [],
    }));
  }, [items]);

  return (
    <div
      className={cn(
        'bg-background flex h-full flex-col overflow-hidden transition-all duration-200',
        isOpen ? 'w-64' : 'w-16',
      )}
    >
      <div
        className={cn(
          'flex h-14 shrink-0 items-center overflow-hidden border-b',
          isOpen ? 'justify-between gap-2 px-3' : 'justify-center px-2',
        )}
      >
        {isOpen && (
          <div className="flex min-w-0 flex-1 items-center overflow-hidden">
            <img src={logoHaoxing} alt="Logo Haoxing" className="max-h-11 w-auto max-w-full object-contain" />
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={isOpen ? 'Tutup sidebar' : 'Buka sidebar'}
          aria-expanded={isOpen}
          title={isOpen ? 'Tutup sidebar' : 'Buka sidebar'}
          className="text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-ring/50 flex size-8 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:ring-[3px]"
        >
          {isOpen ? (
            <PanelLeftClose className="size-4" aria-hidden="true" />
          ) : (
            <PanelLeftOpen className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <nav aria-label="Menu utama" className="flex-1 overflow-y-auto p-2">
        <div className="flex flex-col gap-4">
          {groupedItems.map((group, groupIndex) => (
            <div key={group.title} className="flex flex-col gap-1">
              {isOpen ? (
                <div className="text-muted-foreground/80 px-3 py-1 text-[11px] font-semibold tracking-wider uppercase">
                  {group.title}
                </div>
              ) : (
                groupIndex > 0 && <div className="border-border/60 mx-2 my-1 border-t" />
              )}

              <ul className="flex flex-col gap-1">
                {group.items.map(({ path, label, icon: Icon }) => (
                  <li key={path}>
                    <NavLink
                      to={path}
                      end={path === '/portal' || path === '/'}
                      onClick={onNavigate}
                      title={!isOpen ? label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'focus-visible:ring-ring/50 flex items-center rounded-md py-2 text-sm font-bold transition-colors outline-none focus-visible:ring-[3px]',
                          isOpen ? 'gap-3 px-3' : 'justify-center px-2',
                          isActive
                            ? 'bg-accent text-accent-foreground'
                            : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                        )
                      }
                    >
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      {isOpen && <span className="truncate">{label}</span>}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>
      {isOpen ? (
        <div className="mt-auto flex flex-col gap-3 border-t p-3">
          <Button asChild variant="outline" className="h-auto justify-between gap-3 rounded-lg px-3 py-2.5">
            <a href={ANALYTICS_DASHBOARD_URL} target="_blank" rel="noopener noreferrer">
              <span className="flex items-center gap-2.5">
                <LayoutDashboard className="text-primary" />
                <span className="flex flex-col text-left">
                  <span className="text-sm leading-tight font-medium">Dashboard analitik</span>
                  <span className="text-muted-foreground font-mono text-xs">streamlit.app</span>
                </span>
              </span>
              <ExternalLink className="text-muted-foreground" aria-hidden="true" />
              <span className="sr-only">(buka di tab baru)</span>
            </a>
          </Button>
        </div>
      ) : (
        <div className="mt-auto flex justify-center border-t p-2">
          <Button asChild variant="outline" size="icon" className="size-9 rounded-lg">
            <a
              href={ANALYTICS_DASHBOARD_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Buka dashboard analitik (tab baru)"
              title="Dashboard analitik"
            >
              <LayoutDashboard className="text-primary size-4" />
            </a>
          </Button>
        </div>
      )}
    </div>
  );
}
