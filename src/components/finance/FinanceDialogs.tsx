import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';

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
import {
  ledgerFormSchema,
  paymentFormSchema,
  refundFormSchema,
  type LedgerFormValues,
  type PaymentFormValues,
  type RefundFormValues,
} from '@/schemas/finance.schema';
import {
  LEDGER_CATEGORY_LABELS,
  PAYMENT_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
  type LedgerResponse,
  type PaymentDetailResponse,
} from '@/types/finance.types';

function formatRupiah(value: string | number | null | undefined): string {
  const numeric = typeof value === 'number' ? value : Number(value ?? 0);
  if (!Number.isFinite(numeric)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(numeric);
}

interface LedgerFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingLedger: LedgerResponse | null;
  isSubmitting: boolean;
  onSubmitValues: (values: LedgerFormValues) => Promise<void>;
}

export function LedgerFormDialog({
  open,
  onOpenChange,
  editingLedger,
  isSubmitting,
  onSubmitValues,
}: LedgerFormDialogProps) {
  const isEdit = Boolean(editingLedger);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LedgerFormValues>({
    resolver: zodResolver(ledgerFormSchema),
    defaultValues: {
      txDate: '',
      txType: 'keluar',
      category: 'operasional_lain',
      description: '',
      amountIdr: 0,
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editingLedger) {
      reset({
        txDate: editingLedger.txDate.slice(0, 10),
        txType: editingLedger.txType,
        category: editingLedger.category,
        description: editingLedger.description,
        amountIdr: Number(editingLedger.amountIdr ?? 0),
      });
    } else {
      reset({
        txDate: new Date().toISOString().slice(0, 10),
        txType: 'keluar',
        category: 'operasional_lain',
        description: '',
        amountIdr: 0,
      });
    }
  }, [open, editingLedger, reset]);

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Transaksi Buku Kas' : 'Catat Transaksi Buku Kas'}</DialogTitle>
          <DialogDescription>Catat arus kas masuk atau keluar operasional lembaga.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmitValues)} noValidate>
          <FieldGroup className="gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.txType)}>
                <FieldLabel htmlFor="led-type">Tipe Transaksi *</FieldLabel>
                <Controller
                  control={control}
                  name="txType"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="led-type" className="w-full" aria-invalid={Boolean(errors.txType)}>
                        <SelectValue placeholder="Pilih tipe" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="masuk">Pemasukan</SelectItem>
                        <SelectItem value="keluar">Pengeluaran</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={[errors.txType]} />
              </Field>

              <Field data-invalid={Boolean(errors.category)}>
                <FieldLabel htmlFor="led-cat">Kategori *</FieldLabel>
                <Controller
                  control={control}
                  name="category"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="led-cat" className="w-full" aria-invalid={Boolean(errors.category)}>
                        <SelectValue placeholder="Pilih kategori" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(LEDGER_CATEGORY_LABELS).map(([key, label]) => (
                          <SelectItem key={key} value={key}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={[errors.category]} />
              </Field>

              <Field data-invalid={Boolean(errors.amountIdr)}>
                <FieldLabel htmlFor="led-amount">Nominal (IDR) *</FieldLabel>
                <Input id="led-amount" type="number" {...register('amountIdr')} />
                <FieldError errors={[errors.amountIdr]} />
              </Field>

              <Field data-invalid={Boolean(errors.txDate)}>
                <FieldLabel htmlFor="led-date">Tanggal Transaksi</FieldLabel>
                <Input id="led-date" type="date" {...register('txDate')} />
                <FieldError errors={[errors.txDate]} />
              </Field>
            </div>

            <Field data-invalid={Boolean(errors.description)}>
              <FieldLabel htmlFor="led-desc">Keterangan *</FieldLabel>
              <Textarea
                id="led-desc"
                rows={3}
                {...register('description')}
                placeholder="Contoh: Pembayaran listrik studio bulan ini"
              />
              <FieldError errors={[errors.description]} />
            </Field>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isSubmitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Catat Transaksi'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface PaymentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSubmitting: boolean;
  onSubmitValues: (values: PaymentFormValues) => Promise<void>;
}

export function PaymentFormDialog({ open, onOpenChange, isSubmitting, onSubmitValues }: PaymentFormDialogProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: {
      registrationId: '',
      studentId: '',
      amountIdr: 0,
      method: 'transfer',
      paymentKind: 'dp',
      paidDate: '',
      description: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      registrationId: '',
      studentId: '',
      amountIdr: 0,
      method: 'transfer',
      paymentKind: 'dp',
      paidDate: new Date().toISOString().slice(0, 10),
      description: '',
    });
  }, [open, reset]);

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Catat Pembayaran Siswa</DialogTitle>
          <DialogDescription>
            Pembayaran yang dicatat akan otomatis membuat entri pemasukan di Buku Kas.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmitValues)} noValidate>
          <FieldGroup className="gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.registrationId)}>
                <FieldLabel htmlFor="pay-reg">ID Registrasi *</FieldLabel>
                <Input id="pay-reg" {...register('registrationId')} placeholder="REG-2026-001" />
                <FieldError errors={[errors.registrationId]} />
              </Field>

              <Field data-invalid={Boolean(errors.studentId)}>
                <FieldLabel htmlFor="pay-student">ID Siswa (opsional)</FieldLabel>
                <Input id="pay-student" {...register('studentId')} placeholder="HX-26101" />
                <FieldError errors={[errors.studentId]} />
              </Field>

              <Field data-invalid={Boolean(errors.amountIdr)}>
                <FieldLabel htmlFor="pay-amount">Nominal (IDR) *</FieldLabel>
                <Input id="pay-amount" type="number" {...register('amountIdr')} />
                <FieldError errors={[errors.amountIdr]} />
              </Field>

              <Field data-invalid={Boolean(errors.paidDate)}>
                <FieldLabel htmlFor="pay-date">Tanggal Bayar</FieldLabel>
                <Input id="pay-date" type="date" {...register('paidDate')} />
                <FieldError errors={[errors.paidDate]} />
              </Field>

              <Field data-invalid={Boolean(errors.method)}>
                <FieldLabel htmlFor="pay-method">Metode *</FieldLabel>
                <Controller
                  control={control}
                  name="method"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="pay-method" className="w-full" aria-invalid={Boolean(errors.method)}>
                        <SelectValue placeholder="Pilih metode" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
                          <SelectItem key={key} value={key}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={[errors.method]} />
              </Field>

              <Field data-invalid={Boolean(errors.paymentKind)}>
                <FieldLabel htmlFor="pay-kind">Jenis Pembayaran *</FieldLabel>
                <Controller
                  control={control}
                  name="paymentKind"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="pay-kind" className="w-full" aria-invalid={Boolean(errors.paymentKind)}>
                        <SelectValue placeholder="Pilih jenis pembayaran" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(PAYMENT_KIND_LABELS).map(([key, label]) => (
                          <SelectItem key={key} value={key}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={[errors.paymentKind]} />
              </Field>
            </div>

            <Field data-invalid={Boolean(errors.description)}>
              <FieldLabel htmlFor="pay-desc">Keterangan (opsional)</FieldLabel>
              <Input id="pay-desc" {...register('description')} placeholder="Catatan pembayaran..." />
              <FieldError errors={[errors.description]} />
            </Field>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isSubmitting ? 'Menyimpan...' : 'Catat Pembayaran'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface PaymentDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  detail: PaymentDetailResponse | null;
  isLoading: boolean;
}

export function PaymentDetailDialog({ open, onOpenChange, detail, isLoading }: PaymentDetailDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Detail Pembayaran &amp; Tagihan</DialogTitle>
          <DialogDescription>Ringkasan pembayaran siswa beserta sisa tagihan registrasi.</DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : !detail ? (
          <p className="text-muted-foreground py-4 text-sm">Detail pembayaran tidak ditemukan.</p>
        ) : (
          <div className="space-y-4 text-sm">
            <div className="bg-muted/30 rounded-lg border p-3.5">
              <p className="font-heading text-base font-medium">{detail.studentName ?? detail.studentId}</p>
              <p className="text-muted-foreground font-mono text-xs">
                ID Bayar: {detail.paymentId} · Reg: {detail.registrationId}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg border p-3.5 text-xs">
              <div>
                <span className="text-muted-foreground">Nominal Bayar</span>
                <p className="font-heading mt-0.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                  {formatRupiah(detail.amountIdr)}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Metode &amp; Jenis</span>
                <p className="mt-0.5 font-medium">
                  {PAYMENT_METHOD_LABELS[detail.method]} · {PAYMENT_KIND_LABELS[detail.paymentKind]}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Total Tagihan</span>
                <p className="mt-0.5 font-mono font-medium">{formatRupiah(detail.registrationTotalPriceIdr)}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Sisa Tagihan</span>
                <p className="mt-0.5 font-mono font-medium text-rose-700 dark:text-rose-400">
                  {formatRupiah(detail.remainingBalanceIdr)}
                </p>
              </div>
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

interface RefundFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSubmitting: boolean;
  onSubmitValues: (values: RefundFormValues) => Promise<void>;
}

export function RefundFormDialog({ open, onOpenChange, isSubmitting, onSubmitValues }: RefundFormDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RefundFormValues>({
    resolver: zodResolver(refundFormSchema),
    defaultValues: {
      registrationId: '',
      studentId: '',
      requestDate: '',
      reason: '',
      hasAttendedClass: false,
      notes: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      registrationId: '',
      studentId: '',
      requestDate: new Date().toISOString().slice(0, 10),
      reason: '',
      hasAttendedClass: false,
      notes: '',
    });
  }, [open, reset]);

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Catat Pengajuan Refund</DialogTitle>
          <DialogDescription>Ajukan permohonan refund berdasarkan ID registrasi siswa.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmitValues)} noValidate>
          <FieldGroup className="gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.registrationId)}>
                <FieldLabel htmlFor="ref-reg">ID Registrasi *</FieldLabel>
                <Input id="ref-reg" {...register('registrationId')} placeholder="REG-2026-001" />
                <FieldError errors={[errors.registrationId]} />
              </Field>

              <Field data-invalid={Boolean(errors.studentId)}>
                <FieldLabel htmlFor="ref-student">ID Siswa (opsional)</FieldLabel>
                <Input id="ref-student" {...register('studentId')} placeholder="HX-26101" />
                <FieldError errors={[errors.studentId]} />
              </Field>
            </div>

            <Field data-invalid={Boolean(errors.requestDate)}>
              <FieldLabel htmlFor="ref-date">Tanggal Pengajuan</FieldLabel>
              <Input id="ref-date" type="date" {...register('requestDate')} />
              <FieldError errors={[errors.requestDate]} />
            </Field>

            <Field data-invalid={Boolean(errors.reason)}>
              <FieldLabel htmlFor="ref-reason">Alasan Refund *</FieldLabel>
              <Textarea
                id="ref-reason"
                rows={3}
                {...register('reason')}
                placeholder="Alasan pembatalan / pengajuan refund..."
              />
              <FieldError errors={[errors.reason]} />
            </Field>

            <label className="text-foreground inline-flex items-center gap-2 text-sm">
              <input type="checkbox" {...register('hasAttendedClass')} className="rounded border" />
              Siswa sudah pernah mengikuti kelas
            </label>

            <Field data-invalid={Boolean(errors.notes)}>
              <FieldLabel htmlFor="ref-notes">Catatan Tambahan</FieldLabel>
              <Input id="ref-notes" {...register('notes')} placeholder="Opsional" />
              <FieldError errors={[errors.notes]} />
            </Field>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isSubmitting ? 'Menyimpan...' : 'Catat Pengajuan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
