import { z } from 'zod';

export const studentFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter').max(120),
  phone: z.string().trim().min(6, 'Nomor telepon minimal 6 karakter').max(30),
  city: z.string().trim().max(80).optional(),
  age: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || (/^\d+$/.test(val) && Number(val) >= 1 && Number(val) <= 120),
      'Usia harus angka 1–120',
    ),
  highestHskCert: z.string().trim().max(40).optional(),
  recommendedHsk: z.string().trim().max(40).optional(),
  status: z.enum(['calon', 'terdaftar', 'aktif', 'selesai', 'batal']),
  hasPretest: z.boolean(),
  isArchived: z.boolean(),
  notes: z.string().trim().max(500).optional(),
});

export type StudentFormValues = z.infer<typeof studentFormSchema>;
