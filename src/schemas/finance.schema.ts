import { z } from 'zod';

export const ledgerFormSchema = z.object({
  txDate: z.string().trim().optional(),
  txType: z.enum(['masuk', 'keluar']),
  category: z.enum([
    'pembayaran_siswa',
    'sewa_studio',
    'internet_listrik',
    'iklan',
    'gaji_pengajar',
    'operasional_lain',
  ]),
  description: z.string().trim().min(2, 'Keterangan wajib diisi').max(300),
  amountIdr: z.coerce.number().positive('Nominal harus lebih dari 0'),
});

export type LedgerFormValues = z.infer<typeof ledgerFormSchema>;

export const paymentFormSchema = z.object({
  registrationId: z.string().trim().min(1, 'ID Registrasi wajib diisi'),
  studentId: z.string().trim().optional(),
  amountIdr: z.coerce.number().positive('Nominal harus lebih dari 0'),
  method: z.enum(['transfer', 'qris', 'tunai']),
  paymentKind: z.enum(['dp', 'pelunasan']),
  paidDate: z.string().trim().optional(),
  description: z.string().trim().max(300).optional(),
});

export type PaymentFormValues = z.infer<typeof paymentFormSchema>;

export const refundFormSchema = z.object({
  registrationId: z.string().trim().min(1, 'ID Registrasi wajib diisi'),
  studentId: z.string().trim().optional(),
  requestDate: z.string().trim().optional(),
  reason: z.string().trim().min(3, 'Alasan pengajuan wajib diisi').max(500),
  hasAttendedClass: z.boolean(),
  notes: z.string().trim().max(500).optional(),
});

export type RefundFormValues = z.infer<typeof refundFormSchema>;
