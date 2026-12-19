import { useEffect, useState } from 'react';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface SortableRowProps {
  rowId: string;
  value: string;
  index: number;
  placeholder: string;
  maxLength: number;
  disabled: boolean;
  onChange: (nextValue: string) => void;
  onRemove: () => void;
}

function SortableRow({
  rowId,
  value,
  index,
  placeholder,
  maxLength,
  disabled,
  onChange,
  onRemove,
}: SortableRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: rowId,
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
      className={`bg-background flex items-center gap-2 rounded-none border p-1.5 ${
        isDragging ? 'border-primary z-10 shadow-md' : ''
      }`}
    >
      <button
        type="button"
        disabled={disabled}
        aria-label={`Geser urutan baris ${index + 1}`}
        className="text-muted-foreground hover:text-foreground cursor-grab p-1 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </button>

      <input
        type="text"
        value={value}
        maxLength={maxLength}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="bg-background min-w-0 flex-1 rounded-none border px-2.5 py-1.5 text-sm"
      />

      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={disabled}
        aria-label={`Hapus baris ${index + 1}`}
        className="text-destructive size-8 shrink-0 rounded-none"
        onClick={onRemove}
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  );
}

interface SortableStringListInputProps {
  label: string;
  values: string[];
  onChange: (nextValues: string[]) => void;
  disabled?: boolean;
  maxItems?: number;
  maxLength?: number;
  placeholder?: string;
  addLabel?: string;
}

export function SortableStringListInput({
  label,
  values,
  onChange,
  disabled = false,
  maxItems = 6,
  maxLength = 120,
  placeholder = 'Tulis pengalaman atau sertifikasi...',
  addLabel = 'Tambah Pengalaman',
}: SortableStringListInputProps) {
  const [rowIds, setRowIds] = useState<string[]>(() =>
    values.map((_, index) => `row-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`),
  );

  useEffect(() => {
    setRowIds((prev) => {
      if (prev.length === values.length) return prev;
      if (prev.length < values.length) {
        const extra = Array.from({ length: values.length - prev.length }, (_, offset) => {
          return `row-${Date.now()}-${prev.length + offset}-${Math.random().toString(36).slice(2, 6)}`;
        });
        return [...prev, ...extra];
      }
      return prev.slice(0, values.length);
    });
  }, [values.length]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = rowIds.indexOf(String(active.id));
    const newIndex = rowIds.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;

    setRowIds((prev) => arrayMove(prev, oldIndex, newIndex));
    onChange(arrayMove(values, oldIndex, newIndex));
  }

  function handleRowChange(index: number, nextValue: string) {
    const next = [...values];
    next[index] = nextValue;
    onChange(next);
  }

  function handleAddRow() {
    if (values.length >= maxItems) return;
    const nextId = `row-${Date.now()}-${values.length}-${Math.random().toString(36).slice(2, 6)}`;
    setRowIds((prev) => [...prev, nextId]);
    onChange([...values, '']);
  }

  function handleRemoveRow(index: number) {
    setRowIds((prev) => prev.filter((_, idx) => idx !== index));
    onChange(values.filter((_, idx) => idx !== index));
  }

  return (
    <div className="bg-muted/20 space-y-2.5 rounded-none border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold">
          {label} ({values.length}/{maxItems})
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 rounded-none px-2.5 text-xs"
          disabled={disabled || values.length >= maxItems}
          onClick={handleAddRow}
        >
          <Plus className="size-3.5" />
          {addLabel}
        </Button>
      </div>

      {values.length === 0 ? (
        <p className="text-muted-foreground border bg-background/60 p-3 text-xs">
          Belum ada pengalaman. Klik <strong>{addLabel}</strong> untuk menambahkan.
        </p>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={rowIds} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">
              {values.map((itemValue, index) => (
                <SortableRow
                  key={rowIds[index] ?? `fallback-${index}`}
                  rowId={rowIds[index] ?? `fallback-${index}`}
                  value={itemValue}
                  index={index}
                  placeholder={placeholder}
                  maxLength={maxLength}
                  disabled={disabled}
                  onChange={(nextValue) => handleRowChange(index, nextValue)}
                  onRemove={() => handleRemoveRow(index)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <p className="text-muted-foreground text-[11px]">
        Tarik ikon titik enam di sebelah kiri untuk mengurutkan posisi pengalaman.
      </p>
    </div>
  );
}
