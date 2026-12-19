import type { ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface ChartCardProps {
  tag: string;
  title: string;
  description?: string;
  badge?: string;
  headerRight?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function ChartCard({ tag, title, description, badge, headerRight, children, className }: ChartCardProps) {
  return (
    <section className={cn('bg-card text-card-foreground flex flex-col border', className)}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted-foreground inline-flex items-center gap-2 font-mono text-[11px] uppercase">
              <span className="bg-primary size-1.5 rounded-[2px]" aria-hidden="true" />
              {tag}
            </span>
            {badge && (
              <Badge variant="outline" className="font-mono text-[10px] font-normal">
                {badge}
              </Badge>
            )}
          </div>
          <h3 className="font-heading text-foreground text-lg font-medium tracking-tight">{title}</h3>
          {description && <p className="text-muted-foreground text-xs leading-relaxed">{description}</p>}
        </div>
        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </header>
      <div className="flex-1 p-5">{children}</div>
    </section>
  );
}
