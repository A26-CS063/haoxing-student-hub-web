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
import {
  periodFormSchema,
  programFormSchema,
  teacherFormSchema,
  type PeriodFormValues,
  type ProgramFormValues,
  type TeacherFormValues,
} from '@/schemas/program.schema';
import type { PeriodResponse, ProgramResponse, TeacherResponse } from '@/types/program.types';

interface ProgramFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingProgram: ProgramResponse | null;
  isSubmitting: boolean;
  onSubmitValues: (values: ProgramFormValues) => Promise<void>;
}

export function ProgramFormDialog({
  open,
  onOpenChange,
  editingProgram,
  isSubmitting,
  onSubmitValues,
}: ProgramFormDialogProps) {
  const isEdit = Boolean(editingProgram);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProgramFormValues>({
    resolver: zodResolver(programFormSchema),
    defaultValues: {
      programName: '',
      programType: 'reguler',
      levelCode: '',
      availableModes: 'online,offline',
      priceIdr: 0,
      defaultQuota: 15,
      sessionCount: 20,
      requiresPretest: false,
      requiredHskCert: '',
      packageComponents: '',
      isActive: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editingProgram) {
      reset({
        programName: editingProgram.programName,
        programType: editingProgram.programType,
        levelCode: editingProgram.levelCode,
        availableModes: editingProgram.availableModes,
        priceIdr: Number(editingProgram.priceIdr ?? 0),
        defaultQuota: editingProgram.defaultQuota,
        sessionCount: editingProgram.sessionCount,
        requiresPretest: editingProgram.requiresPretest,
        requiredHskCert: editingProgram.requiredHskCert ?? '',
        packageComponents: editingProgram.packageComponents ?? '',
        isActive: editingProgram.isActive,
      });
    } else {
      reset({
        programName: '',
        programType: 'reguler',
        levelCode: '',
        availableModes: 'online,offline',
        priceIdr: 0,
        defaultQuota: 15,
        sessionCount: 20,
        requiresPretest: false,
        requiredHskCert: '',
        packageComponents: '',
        isActive: true,
      });
    }
  }, [open, editingProgram, reset]);

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Program Belajar' : 'Tambah Program Belajar'}</DialogTitle>
          <DialogDescription>Lengkapi detail program kursus, tarif, kuota, dan jumlah sesi.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmitValues)} noValidate>
          <FieldGroup className="gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.programName)}>
                <FieldLabel htmlFor="prg-name">Nama Program *</FieldLabel>
                <Input id="prg-name" {...register('programName')} placeholder="HSK 1 Reguler" />
                <FieldError errors={[errors.programName]} />
              </Field>

              <Field data-invalid={Boolean(errors.programType)}>
                <FieldLabel htmlFor="prg-type">Tipe Program *</FieldLabel>
                <Input id="prg-type" {...register('programType')} placeholder="reguler / paket / shuo" />
                <FieldError errors={[errors.programType]} />
              </Field>

              <Field data-invalid={Boolean(errors.levelCode)}>
                <FieldLabel htmlFor="prg-level">Kode Level *</FieldLabel>
                <Input id="prg-level" {...register('levelCode')} placeholder="HSK1 / SHUO3" />
                <FieldError errors={[errors.levelCode]} />
              </Field>

              <Field data-invalid={Boolean(errors.availableModes)}>
                <FieldLabel htmlFor="prg-modes">Mode Tersedia *</FieldLabel>
                <Input id="prg-modes" {...register('availableModes')} placeholder="online,offline" />
                <FieldError errors={[errors.availableModes]} />
              </Field>

              <Field data-invalid={Boolean(errors.priceIdr)}>
                <FieldLabel htmlFor="prg-price">Biaya (IDR) *</FieldLabel>
                <Input id="prg-price" type="number" {...register('priceIdr')} />
                <FieldError errors={[errors.priceIdr]} />
              </Field>

              <Field data-invalid={Boolean(errors.defaultQuota)}>
                <FieldLabel htmlFor="prg-quota">Kuota Default *</FieldLabel>
                <Input id="prg-quota" type="number" {...register('defaultQuota')} />
                <FieldError errors={[errors.defaultQuota]} />
              </Field>

              <Field data-invalid={Boolean(errors.sessionCount)}>
                <FieldLabel htmlFor="prg-sessions">Jumlah Sesi *</FieldLabel>
                <Input id="prg-sessions" type="number" {...register('sessionCount')} />
                <FieldError errors={[errors.sessionCount]} />
              </Field>

              <Field data-invalid={Boolean(errors.requiredHskCert)}>
                <FieldLabel htmlFor="prg-cert">Syarat Sertifikat HSK</FieldLabel>
                <Input id="prg-cert" {...register('requiredHskCert')} placeholder="Opsional" />
                <FieldError errors={[errors.requiredHskCert]} />
              </Field>
            </div>

            <Field data-invalid={Boolean(errors.packageComponents)}>
              <FieldLabel htmlFor="prg-comp">Komponen Paket</FieldLabel>
              <Input id="prg-comp" {...register('packageComponents')} placeholder="Contoh: HSK, Grammar, Shuo" />
              <FieldError errors={[errors.packageComponents]} />
            </Field>

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="text-foreground inline-flex items-center gap-2 text-sm">
                <input type="checkbox" {...register('requiresPretest')} className="rounded border" />
                Wajib mengikuti pre-test
              </label>
              <label className="text-foreground inline-flex items-center gap-2 text-sm">
                <input type="checkbox" {...register('isActive')} className="rounded border" />
                Program aktif
              </label>
            </div>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isSubmitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Tambah Program'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface TeacherFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingTeacher: TeacherResponse | null;
  isSubmitting: boolean;
  onSubmitValues: (values: TeacherFormValues) => Promise<void>;
}

export function TeacherFormDialog({
  open,
  onOpenChange,
  editingTeacher,
  isSubmitting,
  onSubmitValues,
}: TeacherFormDialogProps) {
  const isEdit = Boolean(editingTeacher);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TeacherFormValues>({
    resolver: zodResolver(teacherFormSchema),
    defaultValues: {
      name: '',
      specialization: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    reset(
      editingTeacher
        ? {
            name: editingTeacher.name,
            specialization: editingTeacher.specialization,
          }
        : {
            name: '',
            specialization: '',
          },
    );
  }, [open, editingTeacher, reset]);

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Data Pengajar' : 'Tambah Pengajar (Laoshi)'}</DialogTitle>
          <DialogDescription>Masukkan nama dan spesialisasi mengajar Laoshi.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmitValues)} noValidate>
          <FieldGroup className="gap-4">
            <Field data-invalid={Boolean(errors.name)}>
              <FieldLabel htmlFor="tch-name">Nama Pengajar *</FieldLabel>
              <Input id="tch-name" {...register('name')} placeholder="Laoshi Mei" />
              <FieldError errors={[errors.name]} />
            </Field>

            <Field data-invalid={Boolean(errors.specialization)}>
              <FieldLabel htmlFor="tch-spec">Spesialisasi *</FieldLabel>
              <Input id="tch-spec" {...register('specialization')} placeholder="HSK 1–3 & Percakapan" />
              <FieldError errors={[errors.specialization]} />
            </Field>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isSubmitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Tambah Pengajar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface PeriodFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingPeriod: PeriodResponse | null;
  isSubmitting: boolean;
  onSubmitValues: (values: PeriodFormValues) => Promise<void>;
}

export function PeriodFormDialog({
  open,
  onOpenChange,
  editingPeriod,
  isSubmitting,
  onSubmitValues,
}: PeriodFormDialogProps) {
  const isEdit = Boolean(editingPeriod);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PeriodFormValues>({
    resolver: zodResolver(periodFormSchema),
    defaultValues: {
      periodId: '',
      month: '',
      startDate: '',
      endDate: '',
      dpDeadline: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editingPeriod) {
      reset({
        periodId: editingPeriod.periodId,
        month: editingPeriod.month,
        startDate: editingPeriod.startDate.slice(0, 10),
        endDate: editingPeriod.endDate.slice(0, 10),
        dpDeadline: editingPeriod.dpDeadline.slice(0, 10),
      });
    } else {
      reset({
        periodId: '',
        month: '',
        startDate: '',
        endDate: '',
        dpDeadline: '',
      });
    }
  }, [open, editingPeriod, reset]);

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Periode Kelas' : 'Tambah Periode Kelas'}</DialogTitle>
          <DialogDescription>
            Tentukan bulan periode, tanggal mulai/selesai, serta batas pembayaran DP.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmitValues)} noValidate>
          <FieldGroup className="gap-4">
            {!isEdit && (
              <Field data-invalid={Boolean(errors.periodId)}>
                <FieldLabel htmlFor="per-id">ID Periode (opsional)</FieldLabel>
                <Input id="per-id" {...register('periodId')} placeholder="Otomatis PRYYYYMM" />
                <FieldError errors={[errors.periodId]} />
              </Field>
            )}

            <Field data-invalid={Boolean(errors.month)}>
              <FieldLabel htmlFor="per-month">Bulan (YYYY-MM) *</FieldLabel>
              <Input id="per-month" type="month" {...register('month')} />
              <FieldError errors={[errors.month]} />
            </Field>

            <Field data-invalid={Boolean(errors.startDate)}>
              <FieldLabel htmlFor="per-start">Tanggal Mulai *</FieldLabel>
              <Input id="per-start" type="date" {...register('startDate')} />
              <FieldError errors={[errors.startDate]} />
            </Field>

            <Field data-invalid={Boolean(errors.endDate)}>
              <FieldLabel htmlFor="per-end">Tanggal Selesai *</FieldLabel>
              <Input id="per-end" type="date" {...register('endDate')} />
              <FieldError errors={[errors.endDate]} />
            </Field>

            <Field data-invalid={Boolean(errors.dpDeadline)}>
              <FieldLabel htmlFor="per-dp">Batas DP *</FieldLabel>
              <Input id="per-dp" type="date" {...register('dpDeadline')} />
              <FieldError errors={[errors.dpDeadline]} />
            </Field>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isSubmitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Tambah Periode'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
