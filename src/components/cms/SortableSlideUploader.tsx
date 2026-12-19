import { useEffect, useState, type ChangeEvent } from 'react';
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
import { Eye, GripVertical, Loader2, Plus, Star, Trash2, Upload } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { safeImageUrl } from '@/lib/cms/links';
import { deleteCmsImage, uploadCmsImage } from '@/services/cms/cmsService';

interface SortableSlideRowProps {
  rowId: string;
  slideUrl: string;
  index: number;
  isCover: boolean;
  disabled: boolean;
  onChangeUrl: (nextUrl: string) => void;
  onSetAsCover: () => void;
  onRemove: () => void;
  onError: (message: string) => void;
}

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function SortableSlideRow({
  rowId,
  slideUrl,
  index,
  isCover,
  disabled,
  onChangeUrl,
  onSetAsCover,
  onRemove,
  onError,
}: SortableSlideRowProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const previewSrc = safeImageUrl(slideUrl);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: rowId,
    disabled,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      onError('Format gambar tidak didukung. Gunakan JPG, PNG, atau WEBP.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      onError('Ukuran gambar terlalu besar. Maksimal 4 MB.');
      return;
    }

    const previousUrl = slideUrl.trim();
    setIsUploading(true);
    try {
      const result = await uploadCmsImage(file, 'alumniStories');
      onChangeUrl(result.imageUrl);
      if (previousUrl.includes('res.cloudinary.com') && previousUrl !== result.imageUrl) {
        void deleteCmsImage({ imageUrl: previousUrl }).catch(() => undefined);
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal mengunggah gambar slide.';
      onError(message);
    } finally {
      setIsUploading(false);
    }
  }

  function handleRemove() {
    const currentUrl = slideUrl.trim();
    onRemove();
    if (currentUrl.includes('res.cloudinary.com')) {
      void deleteCmsImage({ imageUrl: currentUrl }).catch(() => undefined);
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`bg-background space-y-2 rounded-none border p-2.5 ${
        isDragging ? 'border-primary z-10 shadow-md' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled}
            aria-label={`Geser urutan Slide ${index + 1}`}
            className="text-muted-foreground hover:text-foreground cursor-grab p-1 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-4" />
          </button>
          <span className="font-mono text-xs font-semibold">Slide #{index + 1}</span>
          {isCover && (
            <span className="bg-primary/15 text-primary px-1.5 py-0.5 font-mono text-[10px] font-medium">
              Cover Depan
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {previewSrc && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 rounded-none px-2 text-xs"
                onClick={() => setPreviewOpen(true)}
              >
                <Eye className="size-3.5" />
                Preview
              </Button>
              {!isCover && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 rounded-none px-2 text-xs"
                  disabled={disabled || isUploading}
                  onClick={onSetAsCover}
                >
                  <Star className="size-3.5" />
                  Jadikan Cover
                </Button>
              )}
            </>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive h-7 rounded-none px-2 text-xs"
            disabled={disabled || isUploading}
            onClick={handleRemove}
          >
            <Trash2 className="size-3.5" />
            Hapus
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-none px-3 text-xs font-medium transition-colors">
          {isUploading ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5" />}
          {isUploading ? 'Mengunggah...' : 'Upload Slide'}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            disabled={disabled || isUploading}
            onChange={(event) => void handleFileChange(event)}
          />
        </label>

        <input
          type="text"
          value={slideUrl}
          disabled={disabled || isUploading}
          onChange={(event) => onChangeUrl(event.target.value)}
          placeholder="Upload gambar atau tempel URL slide..."
          className="bg-background min-w-0 flex-1 rounded-none border px-2.5 py-1.5 font-mono text-xs"
        />
      </div>

      {previewSrc && (
        <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
          <DialogContent className="max-w-3xl rounded-none p-4">
            <DialogHeader>
              <DialogTitle className="text-sm font-medium">Preview Slide #{index + 1}</DialogTitle>
            </DialogHeader>
            <div className="bg-muted/20 flex max-h-[75vh] items-center justify-center overflow-hidden border p-2">
              <img
                src={previewSrc}
                alt={`Preview Slide ${index + 1}`}
                className="max-h-[70vh] w-auto max-w-full object-contain"
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

interface SortableSlideUploaderProps {
  slides: string[];
  coverImageUrl: string;
  disabled?: boolean;
  maxSlides?: number;
  onChangeSlides: (nextSlides: string[]) => void;
  onChangeCover: (nextCoverUrl: string) => void;
  onError: (message: string) => void;
}

export function SortableSlideUploader({
  slides,
  coverImageUrl,
  disabled = false,
  maxSlides = 12,
  onChangeSlides,
  onChangeCover,
  onError,
}: SortableSlideUploaderProps) {
  const [rowIds, setRowIds] = useState<string[]>(() =>
    slides.map((_, index) => `slide-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`),
  );

  useEffect(() => {
    setRowIds((prev) => {
      if (prev.length === slides.length) return prev;
      if (prev.length < slides.length) {
        const extra = Array.from({ length: slides.length - prev.length }, (_, offset) => {
          return `slide-${Date.now()}-${prev.length + offset}-${Math.random().toString(36).slice(2, 6)}`;
        });
        return [...prev, ...extra];
      }
      return prev.slice(0, slides.length);
    });
  }, [slides.length]);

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
    onChangeSlides(arrayMove(slides, oldIndex, newIndex));
  }

  function handleAddSlide() {
    if (slides.length >= maxSlides) return;
    const nextId = `slide-${Date.now()}-${slides.length}-${Math.random().toString(36).slice(2, 6)}`;
    setRowIds((prev) => [...prev, nextId]);
    onChangeSlides([...slides, '']);
  }

  return (
    <div className="bg-muted/20 space-y-2.5 rounded-none border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold">
          Slide-slide Cerita Alumni ({slides.length}/{maxSlides})
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 rounded-none px-2.5 text-xs"
          disabled={disabled || slides.length >= maxSlides}
          onClick={handleAddSlide}
        >
          <Plus className="size-3.5" />
          Tambah Slide
        </Button>
      </div>

      {slides.length === 0 ? (
        <p className="text-muted-foreground border bg-background/60 p-3 text-xs">
          Belum ada slide. Klik <strong>Tambah Slide</strong> untuk mengunggah gambar slide cerita alumni.
        </p>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={rowIds} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">
              {slides.map((slideUrl, index) => (
                <SortableSlideRow
                  key={rowIds[index] ?? `slide-fallback-${index}`}
                  rowId={rowIds[index] ?? `slide-fallback-${index}`}
                  slideUrl={slideUrl}
                  index={index}
                  isCover={Boolean(slideUrl && coverImageUrl && slideUrl === coverImageUrl)}
                  disabled={disabled}
                  onChangeUrl={(nextUrl) => {
                    const next = [...slides];
                    next[index] = nextUrl;
                    onChangeSlides(next);
                  }}
                  onSetAsCover={() => onChangeCover(slideUrl)}
                  onRemove={() => {
                    setRowIds((prev) => prev.filter((_, idx) => idx !== index));
                    onChangeSlides(slides.filter((_, idx) => idx !== index));
                  }}
                  onError={onError}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <p className="text-muted-foreground text-[11px]">
        Upload gambar untuk setiap slide, tarik ikon titik enam untuk mengatur urutan slide, atau klik{' '}
        <strong>Jadikan Cover</strong> untuk menampilkan slide tersebut di tampilan depan.
      </p>
    </div>
  );
}
