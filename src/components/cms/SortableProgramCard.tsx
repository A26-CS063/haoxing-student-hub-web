import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, PencilLine, Trash2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ProgramResponse } from '@/types/program.types';

interface SortableProgramCardProps {
  program: ProgramResponse;
  disabled: boolean;
  formatRupiah: (value: string | number) => string;
  onEdit: () => void;
  onDelete: () => void;
}

export function SortableProgramCard({
  program,
  disabled,
  formatRupiah,
  onEdit,
  onDelete,
}: SortableProgramCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: program.programId,
    disabled,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`bg-card space-y-3 rounded-none border p-4 ${isDragging ? 'border-primary z-10 shadow-lg' : ''}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <button
            type="button"
            disabled={disabled}
            aria-label={`Geser urutan ${program.programName}`}
            className="text-muted-foreground hover:text-foreground mt-0.5 cursor-grab p-1 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-4" />
          </button>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-primary text-sm font-semibold">{program.programName}</span>
              <Badge variant={program.isActive ? 'default' : 'secondary'} className="rounded-none">
                {program.isActive ? 'Aktif' : 'Nonaktif'}
              </Badge>
              <Badge variant="outline" className="rounded-none font-mono text-[11px]">
                {program.programType} • {program.levelCode}
              </Badge>
            </div>
            <p className="text-muted-foreground text-xs">
              {formatRupiah(program.priceIdr)} • {program.sessionCount} sesi • Kuota {program.defaultQuota} • Mode:{' '}
              {program.availableModes}
            </p>
            {program.packageComponents && (
              <p className="text-muted-foreground text-xs">{program.packageComponents}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-none"
            disabled={disabled}
            onClick={onEdit}
          >
            <PencilLine className="size-3.5" />
            Edit
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive rounded-none"
            disabled={disabled}
            onClick={onDelete}
          >
            <Trash2 className="size-3.5" />
            Hapus
          </Button>
        </div>
      </div>
    </div>
  );
}
