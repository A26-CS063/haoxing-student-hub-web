import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Trash2 } from 'lucide-react';

import { CmsImageUploader } from '@/components/cms/CmsImageUploader';
import { SortableStringListInput } from '@/components/cms/SortableStringListInput';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { CmsTutorItem } from '@/types/cms.types';

interface SortableTutorCardProps {
  sortId: string;
  tutor: CmsTutorItem;
  index: number;
  disabled: boolean;
  onFieldChange: (field: 'name' | 'role' | 'mode' | 'photoUrl', value: string) => void;
  onCredentialsChange: (nextCredentials: string[]) => void;
  onRemove: () => void;
  onError: (message: string) => void;
}

const INPUT_CLASS = 'bg-background w-full rounded-none border px-3 py-2 text-sm';

export function SortableTutorCard({
  sortId,
  tutor,
  index,
  disabled,
  onFieldChange,
  onCredentialsChange,
  onRemove,
  onError,
}: SortableTutorCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: sortId,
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
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={disabled}
            aria-label={`Geser urutan Laoshi #${index + 1}`}
            className="text-muted-foreground hover:text-foreground cursor-grab p-1 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-4" />
          </button>
          <span className="text-primary text-xs font-bold">{tutor.name || 'Laoshi'}</span>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-destructive rounded-none"
          disabled={disabled}
          onClick={onRemove}
        >
          <Trash2 className="size-4" />
          Hapus
        </Button>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-3">
        <input
          type="text"
          placeholder="Nama Laoshi"
          value={tutor.name}
          disabled={disabled}
          onChange={(e) => onFieldChange('name', e.target.value)}
          className={INPUT_CLASS}
        />
        <input
          type="text"
          placeholder="Peran / Sertifikasi utama"
          value={tutor.role ?? ''}
          disabled={disabled}
          onChange={(e) => onFieldChange('role', e.target.value)}
          className={INPUT_CLASS}
        />
        <Select
          value={tutor.mode}
          disabled={disabled}
          onValueChange={(value) => onFieldChange('mode', value)}
        >
          <SelectTrigger className="w-full rounded-none">
            <SelectValue placeholder="Pilih mode" />
          </SelectTrigger>
          <SelectContent className="rounded-none">
            <SelectItem value="online">Online</SelectItem>
            <SelectItem value="offline">Offline</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <CmsImageUploader
        id={`cms-tutor-photo-${index}`}
        label="Foto Laoshi"
        section="tutors"
        value={tutor.photoUrl ?? ''}
        disabled={disabled}
        onError={onError}
        onChange={(nextUrl) => onFieldChange('photoUrl', nextUrl)}
      />

      <SortableStringListInput
        label="Pengalaman & Kredensial Laoshi"
        values={tutor.credentials ?? []}
        disabled={disabled}
        maxItems={6}
        maxLength={120}
        placeholder="Misal: Alumni Sastra Cina Universitas Brawijaya"
        addLabel="Tambah Pengalaman"
        onChange={onCredentialsChange}
      />
    </div>
  );
}
