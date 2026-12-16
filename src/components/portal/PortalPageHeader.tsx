import type { ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export interface PortalStatItem {
  label: string;
  value: string | number;
  tone?: 'default' | 'success' | 'warning' | 'danger';
  isLoading?: boolean;
}

interface PortalPageHeaderProps {
  tag: string;
  title: string;
  description?: string;
  badge?: string;
  actions?: ReactNode;
  stats?: PortalStatItem[];
  className?: string;
}

export function PortalPageHeader({ tag, title, description, badge, actions, stats, className }: PortalPageHeaderProps) {
  return (
    <section className={cn('bg-background text-foreground relative overflow-hidden border', className)}>
      <div
        aria-hidden="true"
        className="bg-primary/15 pointer-events-none absolute -top-28 -right-20 size-[22rem] rounded-full blur-[100px]"
      />

      <div className="relative flex flex-col gap-5 px-6 py-7 md:flex-row md:items-end md:justify-between md:px-8">
        <div className="flex max-w-2xl flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-muted-foreground inline-flex items-center gap-2 font-mono text-xs">
              <span className="bg-primary size-1.5 rounded-[2px]" aria-hidden="true" />
              {tag}
            </span>
            {badge && (
              <Badge variant="outline" className="font-mono text-xs font-normal">
                {badge}
              </Badge>
            )}
          </div>

          <h1 className="font-heading text-foreground text-3xl font-medium tracking-tighter text-balance md:text-4xl">
            {title}
          </h1>

          {description && <p className="text-muted-foreground max-w-xl text-sm leading-relaxed">{description}</p>}
        </div>

        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>

      {stats && stats.length > 0 && (
        <div
          className={cn(
            'relative grid divide-y border-t sm:divide-x sm:divide-y-0',
            stats.length === 2 && 'sm:grid-cols-2',
            stats.length === 3 && 'sm:grid-cols-3',
            stats.length >= 4 && 'sm:grid-cols-2 lg:grid-cols-4',
          )}
        >
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col gap-1 px-6 py-4 md:px-8">
              {stat.isLoading ? (
                <Skeleton className="my-0.5 h-8 w-32 rounded-none" />
              ) : (
                <p
                  className={cn(
                    'font-heading text-2xl font-medium tracking-tighter md:text-3xl',
                    stat.tone === 'success' && 'text-emerald-700 dark:text-emerald-400',
                    stat.tone === 'warning' && 'text-amber-700 dark:text-amber-400',
                    stat.tone === 'danger' && 'text-rose-700 dark:text-rose-400',
                    (!stat.tone || stat.tone === 'default') && 'text-foreground',
                  )}
                >
                  {stat.value}
                </p>
              )}
              <p className="text-muted-foreground font-mono text-xs">{stat.label}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
