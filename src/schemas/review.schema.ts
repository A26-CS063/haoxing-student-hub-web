import { z } from 'zod';

export const reviewFormSchema = z.object({
  studentId: z.string().trim().min(1, 'ID Siswa wajib diisi'),
  rating: z.coerce.number().int().min(1, 'Rating 1–5').max(5, 'Rating 1–5'),
  reviewDate: z.string().trim().optional(),
  reviewText: z.string().trim().min(3, 'Isi ulasan minimal 3 karakter').max(1000),
  sentimentLabel: z.enum(['', 'positif', 'negatif']),
  labelSource: z.string().trim().max(100).optional(),
});

export type ReviewFormValues = z.infer<typeof reviewFormSchema>;
