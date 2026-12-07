import { useState } from "react";
import { NavLink } from "react-router-dom";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";

import logoHaoxing from "@/assets/logo-haoxing.png";
import { cn } from "@/lib/utils";
import { routesForRole } from "@/routes/routeConfig";
import type { Role } from "@/types/auth";

interface SidebarProps {
  role: Role;
  onNavigate?: () => void;
}

export function Sidebar({ role, onNavigate }: SidebarProps) {
  const items = routesForRole(role);
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div
      className={cn(
        "flex h-full flex-col overflow-hidden bg-background transition-all duration-200",
        isOpen ? "w-64" : "w-16",
      )}
    >
      <div
        className={cn(
          "flex h-14 shrink-0 items-center overflow-hidden border-b",
          isOpen ? "justify-between gap-2 px-3" : "justify-center px-2",
        )}
      >
        {isOpen && (
          <div className="flex min-w-0 flex-1 items-center overflow-hidden">
            <img
              src={logoHaoxing}
              alt="Logo Haoxing"
              className="max-h-11 w-auto max-w-full object-contain"
            />
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={isOpen ? "Tutup sidebar" : "Buka sidebar"}
          aria-expanded={isOpen}
          title={isOpen ? "Tutup sidebar" : "Buka sidebar"}
          className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {isOpen ? (
            <PanelLeftClose className="size-4" aria-hidden="true" />
          ) : (
            <PanelLeftOpen className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <nav aria-label="Menu utama" className="flex-1 overflow-y-auto p-2">
        <ul className="flex flex-col gap-1">
          {items.map(({ path, label, icon: Icon }) => (
            <li key={path}>
              <NavLink
                to={path}
                end={path === "/portal" || path === "/"}
                onClick={onNavigate}
                title={!isOpen ? label : undefined}
                className={({ isActive }) =>
                  cn(
                    "flex items-center rounded-md py-2 text-sm font-bold outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    isOpen ? "gap-3 px-3" : "justify-center px-2",
                    isActive
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                  )
                }
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                {isOpen && <span className="truncate">{label}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}