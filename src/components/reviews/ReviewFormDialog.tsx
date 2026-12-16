import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { reviewFormSchema, type ReviewFormValues } from '@/schemas/review.schema';
import type { ReviewResponse } from '@/types/review.types';

interface ReviewFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingReview: ReviewResponse | null;
  isSubmitting: boolean;
  onSubmitValues: (values: ReviewFormValues) => Promise<void>;
}

export function ReviewFormDialog({
  open,
  onOpenChange,
  editingReview,
  isSubmitting,
  onSubmitValues,
}: ReviewFormDialogProps) {
  const isEdit = Boolean(editingReview);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewFormSchema),
    defaultValues: {
      studentId: '',
      rating: 5,
      reviewDate: '',
      reviewText: '',
      sentimentLabel: '',
      labelSource: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editingReview) {
      reset({
        studentId: editingReview.studentId,
        rating: editingReview.rating,
        reviewDate: editingReview.reviewDate.slice(0, 10),
        reviewText: editingReview.reviewText,
        sentimentLabel: editingReview.sentimentLabel ?? '',
        labelSource: editingReview.labelSource ?? '',
      });
    } else {
      reset({
        studentId: '',
        rating: 5,
        reviewDate: '',
        reviewText: '',
        sentimentLabel: '',
        labelSource: '',
      });
    }
  }, [open, editingReview, reset]);

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Ulasan Siswa' : 'Tambah Ulasan Siswa'}</DialogTitle>
          <DialogDescription>Catat rating, isi ulasan siswa, serta label sentimen.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmitValues)} noValidate>
          <FieldGroup className="gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.studentId)}>
                <FieldLabel htmlFor="rev-student">ID Siswa *</FieldLabel>
                <Input id="rev-student" {...register('studentId')} disabled={isEdit} placeholder="HX-26101" />
                <FieldError errors={[errors.studentId]} />
              </Field>

              <Field data-invalid={Boolean(errors.rating)}>
                <FieldLabel htmlFor="rev-rating">Rating (1–5) *</FieldLabel>
                <select
                  id="rev-rating"
                  {...register('rating')}
                  className="border-input bg-background h-9 w-full rounded-md border px-3 text-sm"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} Bintang
                    </option>
                  ))}
                </select>
                <FieldError errors={[errors.rating]} />
              </Field>

              <Field data-invalid={Boolean(errors.reviewDate)}>
                <FieldLabel htmlFor="rev-date">Tanggal Ulasan</FieldLabel>
                <Input id="rev-date" type="date" {...register('reviewDate')} />
                <FieldError errors={[errors.reviewDate]} />
              </Field>

              <Field data-invalid={Boolean(errors.sentimentLabel)}>
                <FieldLabel htmlFor="rev-sentiment">Sentimen</FieldLabel>
                <select
                  id="rev-sentiment"
                  {...register('sentimentLabel')}
                  className="border-input bg-background h-9 w-full rounded-md border px-3 text-sm"
                >
                  <option value="">Belum Berlabel</option>
                  <option value="positif">Positif</option>
                  <option value="negatif">Negatif</option>
                </select>
                <FieldError errors={[errors.sentimentLabel]} />
              </Field>
            </div>

            <Field data-invalid={Boolean(errors.labelSource)}>
              <FieldLabel htmlFor="rev-source">Sumber Label (opsional)</FieldLabel>
              <Input id="rev-source" {...register('labelSource')} placeholder="manual / google_maps" />
              <FieldError errors={[errors.labelSource]} />
            </Field>

            <Field data-invalid={Boolean(errors.reviewText)}>
              <FieldLabel htmlFor="rev-text">Isi Ulasan *</FieldLabel>
              <Textarea
                id="rev-text"
                rows={4}
                {...register('reviewText')}
                placeholder="Tulis komentar ulasan siswa..."
              />
              <FieldError errors={[errors.reviewText]} />
            </Field>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isSubmitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Simpan Ulasan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
