import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, ChevronsUpDown, Loader2, Search, ShieldCheck } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';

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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useClassesListQuery } from '@/hooks/queries/useClassesQueries';
import { useCheckEnrollmentConflictMutation } from '@/hooks/queries/useEnrollmentsQueries';
import { useStudentsListQuery } from '@/hooks/queries/useStudentsQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { cn } from '@/lib/utils';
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
  const [studentPickerOpen, setStudentPickerOpen] = useState(false);
  const [classPickerOpen, setClassPickerOpen] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');
  const [classSearch, setClassSearch] = useState('');
  const [selectedStudentLabel, setSelectedStudentLabel] = useState('');
  const [selectedClassLabel, setSelectedClassLabel] = useState('');

  const debouncedStudentSearch = useDebouncedValue(studentSearch, 250);
  const debouncedClassSearch = useDebouncedValue(classSearch, 250);

  const studentsQuery = useStudentsListQuery({
    search: debouncedStudentSearch.trim() || undefined,
    page: 1,
    pageSize: 20,
  });
  const classesQuery = useClassesListQuery({
    search: debouncedClassSearch.trim() || undefined,
    page: 1,
    limit: 20,
  });
  const checkConflictMutation = useCheckEnrollmentConflictMutation();

  const {
    register,
    control,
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
    setStudentSearch('');
    setClassSearch('');
    setSelectedStudentLabel('');
    setSelectedClassLabel('');
    setCheckResult(null);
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
      <DialogContent className="rounded-none sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tambah Pendaftaran Kelas</DialogTitle>
          <DialogDescription>
            Cari siswa dan jadwal kelas berdasarkan nama, lalu cek kuota &amp; bentrok jadwal.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmitValues)} noValidate>
          <FieldGroup className="gap-4">
            <Field data-invalid={Boolean(errors.studentId)}>
              <FieldLabel htmlFor="enr-student">Siswa *</FieldLabel>
              <Controller
                control={control}
                name="studentId"
                render={({ field }) => (
                  <Popover open={studentPickerOpen} onOpenChange={setStudentPickerOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        id="enr-student"
                        type="button"
                        variant="outline"
                        role="combobox"
                        aria-expanded={studentPickerOpen}
                        aria-invalid={Boolean(errors.studentId)}
                        className="h-9 w-full justify-between rounded-none px-3 font-normal"
                      >
                        <span className={cn('truncate', !field.value && 'text-muted-foreground')}>
                          {selectedStudentLabel || (field.value ? field.value : 'Cari & pilih siswa...')}
                        </span>
                        <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-(--radix-popover-trigger-width) rounded-none p-0" align="start">
                      <div className="flex items-center border-b px-3">
                        <Search className="text-muted-foreground mr-2 size-4 shrink-0" />
                        <Input
                          value={studentSearch}
                          onChange={(event) => setStudentSearch(event.target.value)}
                          placeholder="Ketik nama, kode, atau WA..."
                          className="h-9 rounded-none border-0 px-0 shadow-none focus-visible:ring-0"
                        />
                      </div>
                      <div className="max-h-56 overflow-y-auto p-1">
                        {studentsQuery.isLoading ? (
                          <div className="text-muted-foreground px-3 py-4 text-center text-xs">Memuat siswa...</div>
                        ) : (studentsQuery.data?.items ?? []).length === 0 ? (
                          <div className="text-muted-foreground px-3 py-4 text-center text-xs">
                            Siswa tidak ditemukan.
                          </div>
                        ) : (
                          (studentsQuery.data?.items ?? []).map((student) => {
                            const label = `${student.fullName} (${student.studentCode || student.studentId})`;
                            const isSelected = field.value === student.studentId;
                            return (
                              <button
                                key={student.studentId}
                                type="button"
                                onClick={() => {
                                  field.onChange(student.studentId);
                                  setSelectedStudentLabel(label);
                                  setCheckResult(null);
                                  setStudentPickerOpen(false);
                                }}
                                className={cn(
                                  'hover:bg-accent hover:text-accent-foreground flex w-full items-center justify-between px-2.5 py-2 text-left text-sm',
                                  isSelected && 'bg-accent/60 font-medium',
                                )}
                              >
                                <span className="truncate">{label}</span>
                                {isSelected && <Check className="text-primary size-4 shrink-0" />}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
              />
              <FieldError errors={[errors.studentId]} />
            </Field>

            <Field data-invalid={Boolean(errors.classId)}>
              <FieldLabel htmlFor="enr-class">Jadwal Kelas *</FieldLabel>
              <Controller
                control={control}
                name="classId"
                render={({ field }) => (
                  <Popover open={classPickerOpen} onOpenChange={setClassPickerOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        id="enr-class"
                        type="button"
                        variant="outline"
                        role="combobox"
                        aria-expanded={classPickerOpen}
                        aria-invalid={Boolean(errors.classId)}
                        className="h-9 w-full justify-between rounded-none px-3 font-normal"
                      >
                        <span className={cn('truncate', !field.value && 'text-muted-foreground')}>
                          {selectedClassLabel || (field.value ? field.value : 'Cari & pilih jadwal kelas...')}
                        </span>
                        <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-(--radix-popover-trigger-width) rounded-none p-0" align="start">
                      <div className="flex items-center border-b px-3">
                        <Search className="text-muted-foreground mr-2 size-4 shrink-0" />
                        <Input
                          value={classSearch}
                          onChange={(event) => setClassSearch(event.target.value)}
                          placeholder="Ketik program, kelompok, ruang..."
                          className="h-9 rounded-none border-0 px-0 shadow-none focus-visible:ring-0"
                        />
                      </div>
                      <div className="max-h-56 overflow-y-auto p-1">
                        {classesQuery.isLoading ? (
                          <div className="text-muted-foreground px-3 py-4 text-center text-xs">
                            Memuat jadwal kelas...
                          </div>
                        ) : (classesQuery.data?.classes ?? []).length === 0 ? (
                          <div className="text-muted-foreground px-3 py-4 text-center text-xs">
                            Kelas tidak ditemukan.
                          </div>
                        ) : (
                          (classesQuery.data?.classes ?? []).map((classItem) => {
                            const label = `${classItem.program.programName} — ${classItem.groupName} (${classItem.startTime}–${classItem.endTime} • sisa ${classItem.remainingQuota})`;
                            const isSelected = field.value === classItem.classId;
                            return (
                              <button
                                key={classItem.classId}
                                type="button"
                                onClick={() => {
                                  field.onChange(classItem.classId);
                                  setSelectedClassLabel(label);
                                  setCheckResult(null);
                                  setClassPickerOpen(false);
                                }}
                                className={cn(
                                  'hover:bg-accent hover:text-accent-foreground flex w-full items-center justify-between px-2.5 py-2 text-left text-sm',
                                  isSelected && 'bg-accent/60 font-medium',
                                )}
                              >
                                <span className="truncate">{label}</span>
                                {isSelected && <Check className="text-primary size-4 shrink-0" />}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
              />
              <FieldError errors={[errors.classId]} />
            </Field>

            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-none"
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
              <Controller
                control={control}
                name="learningMode"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="enr-mode" className="w-full" aria-invalid={Boolean(errors.learningMode)}>
                      <SelectValue placeholder="Pilih mode belajar" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="offline">Offline</SelectItem>
                      <SelectItem value="online">Online</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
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
