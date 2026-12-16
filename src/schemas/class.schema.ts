import { z } from 'zod';

const TIME_REGEX = /^\d{2}:\d{2}$/;

export const classFormSchema = z
  .object({
    periodId: z.string().trim().min(1, 'ID Periode wajib diisi'),
    programId: z.string().trim().min(1, 'ID Program wajib diisi'),
    groupName: z.string().trim().min(1, 'Nama kelompok wajib diisi').max(60),
    teacherId: z.string().trim().min(1, 'ID Pengajar wajib diisi'),
    room: z.string().trim().min(1, 'Ruangan wajib diisi').max(60),
    startTime: z.string().trim().regex(TIME_REGEX, 'Format jam harus HH:mm'),
    endTime: z.string().trim().regex(TIME_REGEX, 'Format jam harus HH:mm'),
    quotaMax: z
      .string()
      .trim()
      .refine((val) => val === '' || (/^\d+$/.test(val) && Number(val) >= 1), 'Kuota minimal 1'),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: 'Jam selesai harus lebih besar dari jam mulai',
    path: ['endTime'],
  });

export type ClassFormValues = z.infer<typeof classFormSchema>;
