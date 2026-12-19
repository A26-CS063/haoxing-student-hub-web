import { useState, type ChangeEvent } from 'react';
import { Eye, Loader2, Trash2, Upload } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { safeImageUrl } from '@/lib/cms/links';
import { deleteCmsImage, uploadCmsImage, type CmsUploadSection } from '@/services/cms/cmsService';

interface CmsImageUploaderProps {
  id: string;
  label: string;
  value: string;
  section?: CmsUploadSection;
  onChange: (nextUrl: string) => void;
  onError: (message: string) => void;
  disabled?: boolean;
  helperText?: string;
  maxBytes?: number;
}

const DEFAULT_MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function CmsImageUploader({
  id,
  label,
  value,
  section = 'general',
  onChange,
  onError,
  disabled = false,
  helperText = 'JPG, PNG, atau WEBP maksimal 4 MB. Otomatis dikonversi ke WebP oleh server.',
  maxBytes = DEFAULT_MAX_BYTES,
}: CmsImageUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const previewSrc = safeImageUrl(value);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      onError('Format gambar tidak didukung. Gunakan JPG, PNG, atau WEBP.');
      return;
    }

    if (file.size > maxBytes) {
      onError('Ukuran gambar terlalu besar. Maksimal 4 MB.');
      return;
    }

    const previousUrl = value.trim();
    setIsUploading(true);
    try {
      const result = await uploadCmsImage(file, section);
      onChange(result.imageUrl);
      if (previousUrl.includes('res.cloudinary.com') && previousUrl !== result.imageUrl) {
        void deleteCmsImage({ imageUrl: previousUrl }).catch(() => undefined);
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal mengunggah gambar.';
      onError(message);
    } finally {
      setIsUploading(false);
    }
  }

  function handleRemoveImage() {
    const currentUrl = value.trim();
    onChange('');
    if (currentUrl.includes('res.cloudinary.com')) {
      void deleteCmsImage({ imageUrl: currentUrl }).catch(() => undefined);
    }
  }

  return (
    <div className="bg-muted/20 space-y-2.5 rounded-none border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold">
          {label}
        </label>
        <div className="flex items-center gap-1">
          {previewSrc && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 rounded-none px-2.5 text-xs"
              onClick={() => setPreviewOpen(true)}
            >
              <Eye className="size-3.5" />
              Preview Gambar
            </Button>
          )}
          {value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive h-7 rounded-none px-2 text-xs"
              disabled={disabled || isUploading}
              onClick={handleRemoveImage}
            >
              <Trash2 className="size-3.5" />
              Hapus Gambar
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-none px-3 text-xs font-medium transition-colors">
          {isUploading ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5" />}
          {isUploading ? 'Mengunggah...' : 'Upload Gambar'}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            disabled={disabled || isUploading}
            onChange={(event) => void handleFileChange(event)}
          />
        </label>

        <input
          id={id}
          type="text"
          value={value}
          disabled={disabled || isUploading}
          onChange={(event) => onChange(event.target.value)}
          placeholder="https://... atau /uploads/..."
          className="bg-background min-w-0 flex-1 rounded-none border px-3 py-2 font-mono text-xs"
        />
      </div>

      <p className="text-muted-foreground text-[11px]">{helperText}</p>

      {previewSrc && (
        <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
          <DialogContent className="max-w-3xl rounded-none p-4">
            <DialogHeader>
              <DialogTitle className="text-sm font-medium">{label}</DialogTitle>
            </DialogHeader>
            <div className="bg-muted/20 flex max-h-[75vh] items-center justify-center overflow-hidden border p-2">
              <img src={previewSrc} alt={label} className="max-h-[70vh] w-auto max-w-full object-contain" />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
