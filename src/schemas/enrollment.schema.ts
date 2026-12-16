import { z } from 'zod';

export const enrollmentFormSchema = z.object({
  studentId: z.string().trim().min(1, 'ID Siswa wajib diisi'),
  classId: z.string().trim().min(1, 'ID Kelas wajib diisi'),
  learningMode: z.enum(['offline', 'online']),
  needsDorm: z.boolean(),
});

export type EnrollmentFormValues = z.infer<typeof enrollmentFormSchema>;
