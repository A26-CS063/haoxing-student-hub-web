import bannerHaoxingNew from '@/assets/brosur-haoxing/Banner Haoxing New 2-10 (1).webp';
import brosurHaoxing01 from '@/assets/brosur-haoxing/Brosur Haoxing-01.webp';
import brosurHaoxing02 from '@/assets/brosur-haoxing/Brosur Haoxing-02.webp';
import brosurHaoxing2 from '@/assets/brosur-haoxing/Brosur Haoxing 2 (1).webp';
import diyah01 from '@/assets/cerita-alumni-haoxing-diyah/2. Cerita Alumni Diyah/Cerita Alumni Diyah-01.webp';
import diyah03 from '@/assets/cerita-alumni-haoxing-diyah/2. Cerita Alumni Diyah/Cerita Alumni Diyah-03.webp';
import diyah04 from '@/assets/cerita-alumni-haoxing-diyah/2. Cerita Alumni Diyah/Cerita Alumni Diyah-04.webp';
import diyah05 from '@/assets/cerita-alumni-haoxing-diyah/2. Cerita Alumni Diyah/Cerita Alumni Diyah-05.webp';
import diyah06 from '@/assets/cerita-alumni-haoxing-diyah/2. Cerita Alumni Diyah/Cerita Alumni Diyah-06.webp';
import diyah07 from '@/assets/cerita-alumni-haoxing-diyah/2. Cerita Alumni Diyah/Cerita Alumni Diyah-07.webp';
import diyah08 from '@/assets/cerita-alumni-haoxing-diyah/2. Cerita Alumni Diyah/Cerita Alumni Diyah-08.webp';
import diyah09 from '@/assets/cerita-alumni-haoxing-diyah/2. Cerita Alumni Diyah/Cerita Alumni Diyah-09.webp';
import utari01 from '@/assets/cerita-alumni-haoxing-utari/3. Cerita Alumni Utari/Cerita Alumni Utari-01.webp';
import utari02 from '@/assets/cerita-alumni-haoxing-utari/3. Cerita Alumni Utari/Cerita Alumni Utari-02.webp';
import utari03 from '@/assets/cerita-alumni-haoxing-utari/3. Cerita Alumni Utari/Cerita Alumni Utari-03.webp';
import utari04 from '@/assets/cerita-alumni-haoxing-utari/3. Cerita Alumni Utari/Cerita Alumni Utari-04.webp';
import utari05 from '@/assets/cerita-alumni-haoxing-utari/3. Cerita Alumni Utari/Cerita Alumni Utari-05.webp';
import utari06 from '@/assets/cerita-alumni-haoxing-utari/3. Cerita Alumni Utari/Cerita Alumni Utari-06.webp';
import utari07 from '@/assets/cerita-alumni-haoxing-utari/3. Cerita Alumni Utari/Cerita Alumni Utari-07.webp';
import utari08 from '@/assets/cerita-alumni-haoxing-utari/3. Cerita Alumni Utari/Cerita Alumni Utari-08.webp';
import kegiatan01 from '@/assets/kegiatan-haoxing/Recap Post Batch 1-01.webp';
import kegiatan02 from '@/assets/kegiatan-haoxing/Recap Post Batch 1-02.webp';
import kegiatan03 from '@/assets/kegiatan-haoxing/Recap Post Batch 1-03.webp';
import kegiatan04 from '@/assets/kegiatan-haoxing/Recap Post Batch 1-04.webp';
import kegiatan05 from '@/assets/kegiatan-haoxing/Recap Post Batch 1-05.webp';
import kegiatan06 from '@/assets/kegiatan-haoxing/Recap Post Batch 1-06.webp';
import kegiatan07 from '@/assets/kegiatan-haoxing/Recap Post Batch 1-07.webp';
import kegiatan08 from '@/assets/kegiatan-haoxing/Recap Post Batch 1-08.webp';
import tentor01 from '@/assets/tentor-haoxing/Tentor-01.webp';
import tentor02 from '@/assets/tentor-haoxing/Tentor-02.webp';
import tentor05 from '@/assets/tentor-haoxing/Tentor-05.webp';
import tentor06 from '@/assets/tentor-haoxing/Tentor-06.webp';
import tentor09 from '@/assets/tentor-haoxing/Tentor-09.webp';
import tentor10 from '@/assets/tentor-haoxing/Tentor-10.webp';
import testimoni01 from '@/assets/testimoni-haoxing/Testimoni-01.webp';
import testimoni02 from '@/assets/testimoni-haoxing/Testimoni-02.webp';
import testimoni03 from '@/assets/testimoni-haoxing/Testimoni-03.webp';
import testimoni04 from '@/assets/testimoni-haoxing/Testimoni-04.webp';
import testimoni05 from '@/assets/testimoni-haoxing/Testimoni-05.webp';
import testimoni06 from '@/assets/testimoni-haoxing/Testimoni-06.webp';
import testimoni08 from '@/assets/testimoni-haoxing/Testimoni-08.webp';

export interface StaticBrochureItem {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  filename: string;
}

export interface StaticTutorItem {
  id: string;
  name: string;
  role: string;
  mode: 'online' | 'offline';
  photo: string;
  credentials: string[];
}

export interface StaticActivityItem {
  id: string;
  title: string;
  caption: string;
  image: string;
}

export interface StaticAlumniStory {
  id: string;
  name: string;
  achievement: string;
  quote: string;
  coverImage: string;
  slides: string[];
}

export interface StaticTestimonialItem {
  id: string;
  name: string;
  program: string;
  quote: string;
  image: string;
}

export const STATIC_BROCHURES: StaticBrochureItem[] = [
  {
    id: 'brosur-1',
    title: 'Brosur Program Haoxing (1)',
    subtitle: 'Ringkasan kelas paket, HSK, Grammar, dan Shuo.',
    image: brosurHaoxing01,
    filename: 'brosur-haoxing-01.webp',
  },
  {
    id: 'brosur-2',
    title: 'Brosur Program Haoxing (2)',
    subtitle: 'Detail biaya paket, kuota kelas, dan fasilitas belajar.',
    image: brosurHaoxing02,
    filename: 'brosur-haoxing-02.webp',
  },
  {
    id: 'brosur-3',
    title: 'Brosur Asrama & Camp Mandarin',
    subtitle: 'Informasi fasilitas asrama dan lingkungan Mandarin Area.',
    image: brosurHaoxing2,
    filename: 'brosur-haoxing-camp.webp',
  },
  {
    id: 'banner-terbaru',
    title: 'Banner Informasi Pendaftaran',
    subtitle: 'Jadwal pendaftaran dan alur penempatan level siswa baru.',
    image: bannerHaoxingNew,
    filename: 'banner-haoxing-terbaru.webp',
  },
];

export const STATIC_TUTORS: StaticTutorItem[] = [
  {
    id: 'madan',
    name: 'Madan Laoshi',
    role: 'Mandarin Translator, Harita Group',
    mode: 'online',
    photo: tentor02,
    credentials: ['Mandarin Translator, Harita Group'],
  },
  {
    id: 'atta',
    name: 'Atta Laoshi',
    role: 'HSK 5 Certified Mandarin',
    mode: 'offline',
    photo: tentor09,
    credentials: ['Pengalaman mengajar 1 tahun lebih', 'HSK 5 Certified Mandarin'],
  },
  {
    id: 'ai',
    name: 'Ai Laoshi',
    role: 'HSK 4 Certified Mandarin',
    mode: 'offline',
    photo: tentor10,
    credentials: ['HSK 4 Certified Mandarin'],
  },
  {
    id: 'neris',
    name: 'Neris Laoshi',
    role: 'Alumni Sastra Cina Universitas Brawijaya',
    mode: 'online',
    photo: tentor01,
    credentials: [
      'Buyer Beauty Miniso Indonesia (Mandarin Speaker)',
      'Alumni Sastra Cina Universitas Brawijaya',
      'Exchange Student di National Taiwan University',
    ],
  },
  {
    id: 'yuli',
    name: 'Yuli Laoshi',
    role: 'Asisten Manager (Mandarin Speaker), Jakarta',
    mode: 'online',
    photo: tentor05,
    credentials: ['Asisten Manager (Mandarin Speaker), Jakarta'],
  },
  {
    id: 'zum',
    name: 'Zum Laoshi',
    role: 'Alumni Sastra Cina Universitas Brawijaya',
    mode: 'offline',
    photo: tentor06,
    credentials: [
      'Alumni Sastra Cina Universitas Brawijaya',
      'Summer Camp Tianjin Foreign Studies University',
      'Pengalaman mengajar 1 tahun lebih',
    ],
  },
];

export const STATIC_ACTIVITIES: StaticActivityItem[] = [
  { id: 'act-1', title: 'Sesi Kelas Batch 1', caption: 'Suasana belajar interaktif di kelas', image: kegiatan01 },
  { id: 'act-2', title: 'Praktik Percakapan', caption: 'Latihan speaking bersama Laoshi', image: kegiatan02 },
  { id: 'act-3', title: 'Belajar Kelompok', caption: 'Diskusi materi dan kosakata', image: kegiatan03 },
  { id: 'act-4', title: 'Kegiatan Camp Mandarin', caption: 'Pembiasaan bahasa di Mandarin Area', image: kegiatan04 },
  { id: 'act-5', title: 'Evaluasi Kelas', caption: 'Pendampingan intensif tiap sesi', image: kegiatan05 },
  { id: 'act-6', title: 'Latihan Hanzi & Grammar', caption: 'Pemahaman struktur kalimat Mandarin', image: kegiatan06 },
  { id: 'act-7', title: 'Kebersamaan Siswa', caption: 'Momen keakraban antar peserta batch', image: kegiatan07 },
  { id: 'act-8', title: 'Recap Batch 1', caption: 'Dokumentasi kegiatan belajar Haoxing', image: kegiatan08 },
];

export const STATIC_ALUMNI_STORIES: StaticAlumniStory[] = [
  {
    id: 'diyah',
    name: 'Diyah',
    achievement: 'Alumni Haoxing Mandarin Center',
    quote:
      'Belajar bertahap dari dasar dengan bimbingan Laoshi membuat saya jauh lebih percaya diri berbicara dan memahami Mandarin.',
    coverImage: diyah01,
    slides: [diyah01, diyah03, diyah04, diyah05, diyah06, diyah07, diyah08, diyah09],
  },
  {
    id: 'utari',
    name: 'Utari',
    achievement: 'Alumni Haoxing Mandarin Center',
    quote:
      'Lingkungan belajar yang suportif dan latihan rutin tiap hari membantu perkembangan bahasa Mandarin terasa nyata.',
    coverImage: utari01,
    slides: [utari01, utari02, utari03, utari04, utari05, utari06, utari07, utari08],
  },
];

export const STATIC_TESTIMONIALS: StaticTestimonialItem[] = [
  {
    id: 'testi-1',
    name: 'Siswa Batch 1',
    program: 'Kelas Paket Offline',
    quote: 'Materinya mudah diikuti dari nol, Laoshi sabar membetulkan nada dan pelafalan satu per satu.',
    image: testimoni01,
  },
  {
    id: 'testi-2',
    name: 'Siswa HSK',
    program: 'Persiapan HSK',
    quote: 'Penjelasan grammar dan latihan soalnya terstruktur, jadi lebih siap menghadapi ujian HSK.',
    image: testimoni02,
  },
  {
    id: 'testi-3',
    name: 'Siswa Shuo',
    program: 'Kelas Percakapan (Shuo)',
    quote: 'Di kelas Shuo benar-benar didorong praktik ngomong Mandarin setiap pertemuan.',
    image: testimoni03,
  },
  {
    id: 'testi-4',
    name: 'Peserta Camp',
    program: 'Mandarin Area & Asrama',
    quote: 'Suasana belajar dan asramanya mendukung banget untuk fokus membiasakan diri pakai Mandarin.',
    image: testimoni04,
  },
  {
    id: 'testi-5',
    name: 'Siswa Online',
    program: 'Kelas Online Interaktif',
    quote: 'Walaupun ikut kelas online, tetap interaktif dan dapat feedback langsung dari pengajar.',
    image: testimoni05,
  },
  {
    id: 'testi-6',
    name: 'Siswa Paket Basic',
    program: 'Paket Basic',
    quote: 'Modul dan bukunya rapi, cocok buat pemula yang belum pernah belajar Hanzi sama sekali.',
    image: testimoni06,
  },
  {
    id: 'testi-8',
    name: 'Alumni Haoxing',
    program: 'Program Reguler',
    quote: 'Belajar jadi lebih terarah karena ada pre-test penempatan level sebelum mulai kelas.',
    image: testimoni08,
  },
];
