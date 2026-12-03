import { ImagePlus, Trash2 } from "lucide-react";
import { useId, useState, type ChangeEvent } from "react";

import { Button } from "@/components/ui/button";
import { safeImageUrl } from "@/lib/cms/links";

interface ImageFieldProps {
  label: string;
  value?: string;
  onChange: (nextUrl: string) => void;
  maxSizeMb?: number;
}

export function ImageField({
  label,
  value = "",
  onChange,
  maxSizeMb = 2,
}: ImageFieldProps) {
  const inputId = useId();
  const [error, setError] = useState<string | null>(null);
  const previewUrl = safeImageUrl(value);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("File harus berupa gambar (JPG, PNG, WEBP, dll.).");
      return;
    }

    const maxBytes = maxSizeMb * 1024 * 1024;
    if (file.size > maxBytes) {
      setError(`Ukuran gambar maksimal ${maxSizeMb} MB.`);
      return;
    }

    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2.5 rounded-2xl border bg-background p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-primary">
          {label}
        </span>
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setError(null);
              onChange("");
            }}
            className="h-7 px-2 text-xs text-destructive hover:text-destructive"
          >
            <Trash2 className="mr-1 size-3.5" /> Hapus
          </Button>
        )}
      </div>

      {previewUrl ? (
        <img
          src={previewUrl}
          alt={label}
          className="h-36 w-full rounded-xl border object-cover"
        />
      ) : (
        <div className="flex h-28 items-center justify-center rounded-xl border border-dashed text-xs text-muted-foreground">
          Belum ada gambar dipilih
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={value}
          onChange={(e) => {
            setError(null);
            onChange(e.target.value);
          }}
          placeholder="Tempel URL gambar atau pilih file..."
          className="flex-1 rounded-lg border bg-card px-3 py-2 text-xs sm:text-sm"
        />
        <label
          htmlFor={inputId}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border bg-card px-3 py-2 text-xs font-semibold text-primary hover:bg-muted"
        >
          <ImagePlus className="size-4" />
          <span>Pilih File</span>
        </label>
        <input
          id={inputId}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="sr-only"
        />
      </div>

      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}