import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';

import { StatusBadge, type StatusTone } from '@/components/portal/StatusBadge';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { studentFormSchema, type StudentFormValues } from '@/schemas/student.schema';
import { STUDENT_STATUSES, STUDENT_STATUS_LABEL, type Student, type StudentStatus } from '@/types/student.type';

const STUDENT_STATUS_TONE: Record<StudentStatus, StatusTone> = {
  calon: 'warning',
  terdaftar: 'info',
  aktif: 'success',
  selesai: 'neutral',
  batal: 'danger',
};

interface StudentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: Student | null;
  isSubmitting: boolean;
  onSubmitValues: (values: StudentFormValues) => Promise<void>;
}

export function StudentFormDialog({
  open,
  onOpenChange,
  student,
  isSubmitting,
  onSubmitValues,
}: StudentFormDialogProps) {
  const isEdit = Boolean(student);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StudentFormValues>({
    resolver: zodResolver(studentFormSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      city: '',
      age: '',
      highestHskCert: '',
      recommendedHsk: '',
      status: 'calon',
      hasPretest: false,
      isArchived: false,
      notes: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (student) {
      reset({
        fullName: student.fullName ?? '',
        phone: student.phone ?? '',
        city: student.city ?? '',
        age: student.age != null ? String(student.age) : '',
        highestHskCert: student.highestHskCert ?? '',
        recommendedHsk: student.recommendedHsk ?? '',
        status: student.status ?? 'calon',
        hasPretest: Boolean(student.hasPretest),
        isArchived: Boolean(student.isArchived),
        notes: student.notes ?? '',
      });
    } else {
      reset({
        fullName: '',
        phone: '',
        city: '',
        age: '',
        highestHskCert: '',
        recommendedHsk: '',
        status: 'calon',
        hasPretest: false,
        isArchived: false,
        notes: '',
      });
    }
  }, [open, student, reset]);

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Perbarui profil siswa ${student?.fullName} (${student?.studentCode}).`
              : 'Lengkapi data siswa baru untuk disimpan ke database.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmitValues)} noValidate>
          <FieldGroup className="gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.fullName)}>
                <FieldLabel htmlFor="st-fullname">Nama Lengkap *</FieldLabel>
                <Input id="st-fullname" {...register('fullName')} placeholder="Nama lengkap siswa" />
                <FieldError errors={[errors.fullName]} />
              </Field>

              <Field data-invalid={Boolean(errors.phone)}>
                <FieldLabel htmlFor="st-phone">Nomor Telepon / WA *</FieldLabel>
                <Input id="st-phone" {...register('phone')} placeholder="0812xxxxxxxx" />
                <FieldError errors={[errors.phone]} />
              </Field>

              <Field data-invalid={Boolean(errors.city)}>
                <FieldLabel htmlFor="st-city">Kota Asal</FieldLabel>
                <Input id="st-city" {...register('city')} placeholder="Surabaya, Jakarta, dll." />
                <FieldError errors={[errors.city]} />
              </Field>

              <Field data-invalid={Boolean(errors.age)}>
                <FieldLabel htmlFor="st-age">Usia</FieldLabel>
                <Input id="st-age" {...register('age')} placeholder="Contoh: 21" />
                <FieldError errors={[errors.age]} />
              </Field>

              <Field data-invalid={Boolean(errors.status)}>
                <FieldLabel htmlFor="st-status">Status</FieldLabel>
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="st-status" className="w-full" aria-invalid={Boolean(errors.status)}>
                        <SelectValue placeholder="Pilih status" />
                      </SelectTrigger>
                      <SelectContent>
                        {STUDENT_STATUSES.map((statusOption) => (
                          <SelectItem key={statusOption} value={statusOption}>
                            {STUDENT_STATUS_LABEL[statusOption]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={[errors.status]} />
              </Field>

              <Field data-invalid={Boolean(errors.highestHskCert)}>
                <FieldLabel htmlFor="st-hsk">Sertifikat HSK Tertinggi</FieldLabel>
                <Input id="st-hsk" {...register('highestHskCert')} placeholder="HSK 3 / Belum ada" />
                <FieldError errors={[errors.highestHskCert]} />
              </Field>

              <Field data-invalid={Boolean(errors.recommendedHsk)}>
                <FieldLabel htmlFor="st-rec-hsk">Rekomendasi Level / HSK</FieldLabel>
                <Input id="st-rec-hsk" {...register('recommendedHsk')} placeholder="HSK 2 / Shuo 3" />
                <FieldError errors={[errors.recommendedHsk]} />
              </Field>
            </div>

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="text-foreground inline-flex items-center gap-2 text-sm">
                <input type="checkbox" {...register('hasPretest')} className="rounded border" />
                Sudah mengikuti pre-test
              </label>
              {isEdit && (
                <label className="text-foreground inline-flex items-center gap-2 text-sm">
                  <input type="checkbox" {...register('isArchived')} className="rounded border" />
                  Arsipkan siswa ini
                </label>
              )}
            </div>

            <Field data-invalid={Boolean(errors.notes)}>
              <FieldLabel htmlFor="st-notes">Catatan</FieldLabel>
              <Textarea id="st-notes" rows={3} {...register('notes')} placeholder="Catatan tambahan..." />
              <FieldError errors={[errors.notes]} />
            </Field>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isSubmitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Tambah Siswa'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface StudentDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: Student | null;
  isLoading: boolean;
}

export function StudentDetailDialog({ open, onOpenChange, student, isLoading }: StudentDetailDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Detail Profil Siswa</DialogTitle>
          <DialogDescription>Informasi lengkap profil akademik dan status siswa.</DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : !student ? (
          <p className="text-muted-foreground py-4 text-sm">Data siswa tidak ditemukan.</p>
        ) : (
          <div className="space-y-4 text-sm">
            <div className="bg-muted/30 flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3.5">
              <div>
                <p className="font-heading text-foreground text-base font-medium">{student.fullName}</p>
                <p className="text-muted-foreground font-mono text-xs">
                  {student.studentId} · Kode: {student.studentCode}
                </p>
              </div>
              <StatusBadge tone={STUDENT_STATUS_TONE[student.status]}>
                {STUDENT_STATUS_LABEL[student.status]}
              </StatusBadge>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg border p-3.5 text-xs">
              <div>
                <span className="text-muted-foreground">Telepon</span>
                <p className="text-foreground mt-0.5 font-mono font-medium">{student.phone || '-'}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Kota</span>
                <p className="text-foreground mt-0.5 font-medium">{student.city || '-'}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Usia</span>
                <p className="text-foreground mt-0.5 font-medium">{student.age ?? '-'}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Pre-test</span>
                <p className="text-foreground mt-0.5 font-medium">{student.hasPretest ? 'Sudah' : 'Belum'}</p>
              </div>
              <div>
                <span className="text-muted-foreground">HSK Tertinggi</span>
                <p className="text-foreground mt-0.5 font-medium">{student.highestHskCert || '-'}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Rekomendasi HSK</span>
                <p className="text-foreground mt-0.5 font-medium">{student.recommendedHsk || '-'}</p>
              </div>
            </div>

            {student.notes && (
              <div className="bg-muted/20 rounded-lg border p-3 text-xs">
                <span className="text-muted-foreground font-mono">Catatan:</span>
                <p className="text-foreground mt-1 whitespace-pre-line">{student.notes}</p>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
