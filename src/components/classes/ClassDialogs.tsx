import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';

import { StatusBadge } from '@/components/portal/StatusBadge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ApiConflictDetail } from '@/lib/api/apiError';
import { classFormSchema, type ClassFormValues } from '@/schemas/class.schema';
import type { ClassScheduleDetail, ClassScheduleSummary } from '@/types/class.types';

const TIME_OPTIONS_24H: string[] = Array.from({ length: 24 * 4 }, (_, index) => {
  const hours = String(Math.floor(index / 4)).padStart(2, '0');
  const minutes = String((index % 4) * 15).padStart(2, '0');
  return `${hours}:${minutes}`;
});

interface TimeFieldControlProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  hasError: boolean;
}

function TimeFieldControl({ id, value, onChange, placeholder, hasError }: TimeFieldControlProps) {
  const [isCustomMode, setIsCustomMode] = useState(() => Boolean(value) && !TIME_OPTIONS_24H.includes(value));

  if (isCustomMode) {
    return (
      <div className="flex gap-1.5">
        <Input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="HH:mm (cth: 16:10)"
          maxLength={5}
          aria-invalid={hasError}
          className="rounded-none font-mono tabular-nums"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 shrink-0 rounded-none px-2.5 text-xs"
          onClick={() => setIsCustomMode(false)}
        >
          Daftar
        </Button>
      </div>
    );
  }

  const options = value && !TIME_OPTIONS_24H.includes(value) ? [value, ...TIME_OPTIONS_24H] : TIME_OPTIONS_24H;

  return (
    <Select
      value={value}
      onValueChange={(nextValue) => {
        if (nextValue === '__custom__') {
          setIsCustomMode(true);
          return;
        }
        onChange(nextValue);
      }}
    >
      <SelectTrigger id={id} className="w-full rounded-none font-mono tabular-nums" aria-invalid={hasError}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className="max-h-60 rounded-none">
        <SelectItem value="__custom__" className="text-primary rounded-none font-medium">
          Custom (ketik manual...)
        </SelectItem>
        {options.map((timeOption) => (
          <SelectItem key={timeOption} value={timeOption} className="rounded-none font-mono tabular-nums">
            {timeOption}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

interface ClassFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingClass: ClassScheduleSummary | null;
  isSubmitting: boolean;
  conflicts?: ApiConflictDetail[];
  onSubmitValues: (values: ClassFormValues) => Promise<void>;
}

export function ClassFormDialog({
  open,
  onOpenChange,
  editingClass,
  isSubmitting,
  conflicts,
  onSubmitValues,
}: ClassFormDialogProps) {
  const isEdit = Boolean(editingClass);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ClassFormValues>({
    resolver: zodResolver(classFormSchema),
    defaultValues: {
      periodId: '',
      programId: '',
      groupName: '',
      teacherId: '',
      room: '',
      startTime: '09:00',
      endTime: '10:30',
      quotaMax: '15',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editingClass) {
      reset({
        periodId: editingClass.periodId,
        programId: editingClass.programId,
        groupName: editingClass.groupName,
        teacherId: editingClass.teacherId,
        room: editingClass.room,
        startTime: editingClass.startTime,
        endTime: editingClass.endTime,
        quotaMax: String(editingClass.quotaMax),
      });
    } else {
      reset({
        periodId: '',
        programId: '',
        groupName: '',
        teacherId: '',
        room: '',
        startTime: '09:00',
        endTime: '10:30',
        quotaMax: '15',
      });
    }
  }, [open, editingClass, reset]);

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Jadwal Kelas' : 'Tambah Jadwal Kelas'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Perbarui jadwal untuk ${editingClass?.program.programName} (${editingClass?.groupName}).`
              : 'Buat jadwal kelas baru. Sistem akan memeriksa bentrok guru dan ruangan secara otomatis.'}
          </DialogDescription>
        </DialogHeader>

        {conflicts && conflicts.length > 0 && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Bentrok Jadwal Terdeteksi</AlertTitle>
            <AlertDescription>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-xs">
                {conflicts.map((c, idx) => (
                  <li key={`${c.conflictingClassId ?? idx}`}>{c.message}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmitValues)} noValidate>
          <FieldGroup className="gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.periodId)}>
                <FieldLabel htmlFor="cls-period">ID Periode *</FieldLabel>
                <Input id="cls-period" {...register('periodId')} disabled={isEdit} placeholder="PR202604" />
                <FieldError errors={[errors.periodId]} />
              </Field>

              <Field data-invalid={Boolean(errors.programId)}>
                <FieldLabel htmlFor="cls-program">ID Program *</FieldLabel>
                <Input id="cls-program" {...register('programId')} disabled={isEdit} placeholder="PRG-HSK1" />
                <FieldError errors={[errors.programId]} />
              </Field>

              <Field data-invalid={Boolean(errors.groupName)}>
                <FieldLabel htmlFor="cls-group">Nama Kelompok *</FieldLabel>
                <Input id="cls-group" {...register('groupName')} placeholder="Kelas A" />
                <FieldError errors={[errors.groupName]} />
              </Field>

              <Field data-invalid={Boolean(errors.teacherId)}>
                <FieldLabel htmlFor="cls-teacher">ID Pengajar *</FieldLabel>
                <Input id="cls-teacher" {...register('teacherId')} placeholder="TCH-01" />
                <FieldError errors={[errors.teacherId]} />
              </Field>

              <Field data-invalid={Boolean(errors.room)}>
                <FieldLabel htmlFor="cls-room">Ruangan *</FieldLabel>
                <Input id="cls-room" {...register('room')} placeholder="Beijing 1 / Zoom 1" />
                <FieldError errors={[errors.room]} />
              </Field>

              <Field data-invalid={Boolean(errors.quotaMax)}>
                <FieldLabel htmlFor="cls-quota">Kuota Maksimal</FieldLabel>
                <Input id="cls-quota" {...register('quotaMax')} placeholder="15" />
                <FieldError errors={[errors.quotaMax]} />
              </Field>

              <Field data-invalid={Boolean(errors.startTime)}>
                <FieldLabel htmlFor="cls-start">Jam Mulai (24 Jam) *</FieldLabel>
                <Controller
                  control={control}
                  name="startTime"
                  render={({ field }) => (
                    <TimeFieldControl
                      id="cls-start"
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Pilih jam mulai"
                      hasError={Boolean(errors.startTime)}
                    />
                  )}
                />
                <FieldError errors={[errors.startTime]} />
              </Field>

              <Field data-invalid={Boolean(errors.endTime)}>
                <FieldLabel htmlFor="cls-end">Jam Selesai (24 Jam) *</FieldLabel>
                <Controller
                  control={control}
                  name="endTime"
                  render={({ field }) => (
                    <TimeFieldControl
                      id="cls-end"
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Pilih jam selesai"
                      hasError={Boolean(errors.endTime)}
                    />
                  )}
                />
                <FieldError errors={[errors.endTime]} />
              </Field>
            </div>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isSubmitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Buat Kelas'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface ClassDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  detail: ClassScheduleDetail | null;
  isLoading: boolean;
}

export function ClassDetailDialog({ open, onOpenChange, detail, isLoading }: ClassDetailDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Detail Kelas &amp; Daftar Siswa</DialogTitle>
          <DialogDescription>
            Informasi jadwal, pengajar, dan daftar siswa yang terdaftar pada kelas ini.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : !detail ? (
          <p className="text-muted-foreground py-4 text-sm">Detail kelas tidak tersedia.</p>
        ) : (
          <div className="space-y-4">
            <div className="bg-muted/30 flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3.5 text-sm">
              <div>
                <p className="font-heading text-foreground font-medium">
                  {detail.program.programName} ({detail.groupName})
                </p>
                <p className="text-muted-foreground font-mono text-xs">
                  {detail.period.month} · {detail.startTime}–{detail.endTime} · Ruang {detail.room} ·{' '}
                  {detail.teacher.name}
                </p>
              </div>
              <StatusBadge tone={detail.isFull ? 'danger' : 'success'}>
                {detail.enrolledCount}/{detail.quotaMax} siswa
              </StatusBadge>
            </div>

            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="font-mono text-xs font-normal">Kode</TableHead>
                    <TableHead className="font-mono text-xs font-normal">Nama Siswa</TableHead>
                    <TableHead className="font-mono text-xs font-normal">Status</TableHead>
                    <TableHead className="font-mono text-xs font-normal">Tanggal Daftar</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detail.enrollments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-muted-foreground py-6 text-center text-xs">
                        Belum ada siswa terdaftar di kelas ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    detail.enrollments.map((enr) => (
                      <TableRow key={enr.enrollmentId}>
                        <TableCell className="font-mono text-xs">{enr.studentCode ?? enr.studentId}</TableCell>
                        <TableCell className="text-xs font-medium">{enr.fullName}</TableCell>
                        <TableCell className="text-muted-foreground font-mono text-xs">{enr.status}</TableCell>
                        <TableCell className="text-muted-foreground font-mono text-xs">
                          {enr.enrolledAt.slice(0, 10)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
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
