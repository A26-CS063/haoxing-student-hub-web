import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  itemLabel?: string;
  onPageChange: (nextPage: number) => void;
  disabled?: boolean;
  className?: string;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  itemLabel = 'data',
  onPageChange,
  disabled = false,
  className,
}: PaginationProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);

  return (
    <div className={cn('bg-muted/20 flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3', className)}>
      <p className="text-muted-foreground font-mono text-xs">
        Halaman <span className="text-foreground font-medium">{safePage}</span> dari{' '}
        <span className="text-foreground font-medium">{safeTotalPages}</span>{' '}
        <span className="text-muted-foreground/70">·</span> {totalItems} {itemLabel}
      </p>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || safePage <= 1}
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          className="h-8 gap-1 rounded-lg px-3 text-xs"
        >
          <ChevronLeft className="size-3.5" aria-hidden="true" />
          Sebelumnya
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || safePage >= safeTotalPages}
          onClick={() => onPageChange(Math.min(safeTotalPages, safePage + 1))}
          className="h-8 gap-1 rounded-lg px-3 text-xs"
        >
          Berikutnya
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
