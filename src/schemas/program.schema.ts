import { z } from 'zod';

export const programFormSchema = z.object({
  programName: z.string().trim().min(2, 'Nama program wajib diisi').max(120),
  programType: z.string().trim().min(1, 'Tipe program wajib diisi').max(40),
  levelCode: z.string().trim().min(1, 'Kode level wajib diisi').max(40),
  availableModes: z.string().trim().min(1, 'Mode belajar wajib diisi').max(60),
  priceIdr: z.coerce.number().min(0, 'Harga minimal Rp 0'),
  defaultQuota: z.coerce.number().int().min(1, 'Kuota minimal 1'),
  sessionCount: z.coerce.number().int().min(1, 'Jumlah sesi minimal 1'),
  requiresPretest: z.boolean(),
  requiredHskCert: z.string().trim().optional(),
  packageComponents: z.string().trim().optional(),
  isActive: z.boolean(),
});

export type ProgramFormValues = z.infer<typeof programFormSchema>;

export const teacherFormSchema = z.object({
  name: z.string().trim().min(2, 'Nama pengajar wajib diisi').max(100),
  specialization: z.string().trim().min(2, 'Spesialisasi wajib diisi').max(255),
});

export type TeacherFormValues = z.infer<typeof teacherFormSchema>;

export const periodFormSchema = z
  .object({
    periodId: z.string().trim().optional(),
    month: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}$/, 'Format bulan harus YYYY-MM'),
    startDate: z.string().trim().min(1, 'Tanggal mulai wajib diisi'),
    endDate: z.string().trim().min(1, 'Tanggal selesai wajib diisi'),
    dpDeadline: z.string().trim().min(1, 'Batas DP wajib diisi'),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: 'Tanggal selesai harus lebih besar dari tanggal mulai',
    path: ['endDate'],
  })
  .refine((data) => data.dpDeadline <= data.endDate, {
    message: 'Batas DP harus sebelum atau sama dengan tanggal selesai',
    path: ['dpDeadline'],
  });

export type PeriodFormValues = z.infer<typeof periodFormSchema>;
