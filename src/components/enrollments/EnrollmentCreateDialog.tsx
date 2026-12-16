import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { StatusBadge } from '@/components/portal/StatusBadge';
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
import { useCheckEnrollmentConflictMutation } from '@/hooks/queries/useEnrollmentsQueries';
import { enrollmentFormSchema, type EnrollmentFormValues } from '@/schemas/enrollment.schema';
import type { EnrollmentCheckResult } from '@/types/enrollment.types';

interface EnrollmentCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSubmitting: boolean;
  onSubmitValues: (values: EnrollmentFormValues) => Promise<void>;
}

export function EnrollmentCreateDialog({
  open,
  onOpenChange,
  isSubmitting,
  onSubmitValues,
}: EnrollmentCreateDialogProps) {
  const [checkResult, setCheckResult] = useState<EnrollmentCheckResult | null>(null);
  const checkConflictMutation = useCheckEnrollmentConflictMutation();

  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<EnrollmentFormValues>({
    resolver: zodResolver(enrollmentFormSchema),
    defaultValues: {
      studentId: '',
      classId: '',
      learningMode: 'offline',
      needsDorm: false,
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      studentId: '',
      classId: '',
      learningMode: 'offline',
      needsDorm: false,
    });
  }, [open, reset]);

  const handleOpenChange = (next: boolean) => {
    if (isSubmitting) return;
    if (!next) setCheckResult(null);
    onOpenChange(next);
  };

  const handleCheckConflict = async () => {
    const { studentId, classId } = getValues();
    if (!studentId.trim() || !classId.trim()) return;
    const res = await checkConflictMutation.mutateAsync({
      studentId,
      classId,
    });
    setCheckResult(res);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tambah Pendaftaran Kelas</DialogTitle>
          <DialogDescription>
            Cek kuota dan bentrok jadwal terlebih dahulu sebelum mendaftarkan siswa.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmitValues)} noValidate>
          <FieldGroup className="gap-4">
            <Field data-invalid={Boolean(errors.studentId)}>
              <FieldLabel htmlFor="enr-student">ID Siswa *</FieldLabel>
              <Input id="enr-student" {...register('studentId')} placeholder="HX-26101" />
              <FieldError errors={[errors.studentId]} />
            </Field>

            <Field data-invalid={Boolean(errors.classId)}>
              <FieldLabel htmlFor="enr-class">ID Kelas *</FieldLabel>
              <Input id="enr-class" {...register('classId')} placeholder="CLS-202604-01" />
              <FieldError errors={[errors.classId]} />
            </Field>

            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={checkConflictMutation.isPending}
                onClick={() => void handleCheckConflict()}
              >
                {checkConflictMutation.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <ShieldCheck className="size-3.5" />
                )}
                Cek Bentrok &amp; Kuota
              </Button>
              {checkResult && (
                <StatusBadge tone={checkResult.eligible ? 'success' : 'danger'}>
                  {checkResult.eligible ? 'Eligible' : 'Ada Konflik / Penuh'}
                </StatusBadge>
              )}
            </div>

            {checkResult && (
              <div className="bg-muted/30 space-y-1.5 rounded-lg border p-3 text-xs">
                <div className="text-muted-foreground font-mono">
                  Kuota: {checkResult.enrolledCount}/{checkResult.quotaMax} (Sisa: {checkResult.remainingQuota})
                </div>
                {checkResult.conflicts.length > 0 && (
                  <ul className="text-destructive list-disc space-y-0.5 pl-4">
                    {checkResult.conflicts.map((c, idx) => (
                      <li key={idx}>
                        [{c.conflictType}] {c.message}
                      </li>
                    ))}
                  </ul>
                )}
                {checkResult.warnings.length > 0 && (
                  <ul className="list-disc space-y-0.5 pl-4 text-amber-700 dark:text-amber-400">
                    {checkResult.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <Field data-invalid={Boolean(errors.learningMode)}>
              <FieldLabel htmlFor="enr-mode">Mode Belajar</FieldLabel>
              <select
                id="enr-mode"
                {...register('learningMode')}
                className="border-input bg-background h-9 w-full rounded-md border px-3 text-sm"
              >
                <option value="offline">Offline</option>
                <option value="online">Online</option>
              </select>
              <FieldError errors={[errors.learningMode]} />
            </Field>

            <label className="text-foreground inline-flex items-center gap-2 text-sm">
              <input type="checkbox" {...register('needsDorm')} className="rounded border" />
              Membutuhkan asrama (dorm)
            </label>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isSubmitting ? 'Mendaftarkan...' : 'Daftarkan Siswa'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
