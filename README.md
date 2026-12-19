# Haoxing Mandarin Center (Frontend)

Kerangka frontend untuk capstone Asah 2026 tim A26-CS063. Stack: Vite, React, TypeScript, Tailwind CSS v4, shadcn/ui, React Router, React Hook Form + Zod.

Cakupan saat ini: **login, penjagaan rute, menu sesuai peran (admin dan pemilik), standardisasi layout & UI halaman portal yang sudah berjalan, serta awal penyambungan ke backend**. Halaman atau modul lain masih bertahap disambungkan dan dirapikan.

## Menjalankan

Butuh Node.js 20.19 atau lebih baru.

```bash
npm install
cp .env.example .env
npm run dev
```

Buka http://localhost:5173. Perintah lain: `npm run typecheck`, `npm run build`, `npm run preview`.

## Panduan desain

Warna: maroon `#54131E`, krem `#FFF9F2`, beige `#DCD4C0`, peach `#FFB992`, arang `#282828`. Huruf: Outfit (judul, Semibold dan Medium) dan Nunito Sans (isi, Bold dan Regular), dipasang lewat paket `@fontsource-variable`. Semua token ada di `src/index.css`.

## Perilaku yang sudah ada

| Kebutuhan                                | Cara kerjanya                                                                                                                                                                                                                 |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hanya pengguna terdaftar yang bisa masuk | `ProtectedRoute` mengarahkan ke `/login` bila belum ada sesi. Email tidak terdaftar dan kata sandi salah memakai pesan yang sama agar daftar akun tidak bocor.                                                                |
| Menu sesuai peran                        | Sidebar dibuat dari `APP_ROUTES` di `src/routes/routeConfig.tsx`, difilter berdasarkan peran. `NavLink` pada rute `/portal` menggunakan `end` agar menu **Beranda** tidak ikut menyala saat berada di sub-rute `/portal/...`. |
| Halaman dibatasi peran                   | `RoleRoute` menampilkan halaman 403 bila peran tidak cocok (mis. pemilik membuka rute terbatas).                                                                                                                              |
| Sesi kedaluwarsa otomatis                | `AuthContext` menjadwalkan logout saat `expiresAt` tercapai dan menampilkan pesan "Sesi berakhir".                                                                                                                            |
| Kembali ke halaman tujuan                | Setelah login, pengguna diarahkan ke `/portal` secara default (atau ke rute portal yang sebelumnya diakses), tidak kembali ke halaman landing `/` maupun `/login`.                                                            |
| Pemilik hanya membaca                    | Halaman tertentu menampilkan lencana "Hanya baca" untuk pemilik. Tombol ubah data nanti harus disembunyikan untuk peran ini.                                                                                                  |
| i                                        |

## Peran dan menu

| Menu / Fitur                 | Admin | Pemilik | Laoshi |
| ---------------------------- | ----- | ------- | ------ |
| Beranda & Analytics Akademik | ya    | ya      | ya     |
| Analytics Keuangan & Refund  | ya    | ya      | tidak  |
| Download Dataset ZIP         | ya    | ya      | tidak  |
| Data siswa                   | ya    | ya      | ya     |
| Pendaftaran kelas            | ya    | ya      | ya     |
| Jadwal kelas                 | ya    | ya      | ya     |
| Penilaian                    | ya    | ya      | ya     |
| Program & jadwal             | ya    | ya      | ya     |
| Keuangan                     | ya    | ya      | tidak  |
| Ulasan siswa                 | ya    | ya      | ya     |
| Asisten AI                   | ya    | ya      | ya     |
| Kelola website (CMS)         | ya    | ya      | tidak  |

## Akun Kredensial Login (Testing)

Gunakan akun di bawah ini pada halaman `/login` untuk menguji hak akses masing-masing peran (kredensial mengikuti data seed/database pada `haoxing-core-api` — silakan sesuaikan nilai password sebelum dibagikan):

| Peran (`role`) | Email                | Password                 | Catatan Akses                                          |
| -------------- | -------------------- | ------------------------ | ------------------------------------------------------ |
| `admin`        | `admin@haoxing.id`   | `<isi-password-admin>`   | Akses penuh seluruh modul, keuangan, dan CMS           |
| `pemilik`      | `pemilik@haoxing.id` | `<isi-password-pemilik>` | Akses penuh setara `admin` (termasuk keuangan/CMS)     |
| `laoshi`       | `laoshi@haoxing.id`  | `<isi-password-laoshi>`  | Akses akademik & AI; menu Keuangan & CMS disembunyikan |

## Perkembangan & penyambungan ke backend

Tahap awal penyambungan ke backend dan penyeragaman UI portal sudah mulai berjalan:

- Halaman utama dan modul portal yang telah distandarisasi layout dan tampilannya (`max-w-7xl` dan gaya konsisten) mencakup `DashboardPage`, `StudentsPage`, `EnrollmentsPage`, `AssessmentsPage`, `AiAssistantPage`, dan `AdminCmsPage`.
- Alur login diperbarui agar default redirect menuju `/portal`, serta import/berkas yang sudah tidak dipakai (`KnowledgeBasePage` dan `login-bg.png`) sudah dibersihkan.
- Status menu aktif di `Sidebar` diperbaiki untuk rute `/portal`.
- Modul `classes`, `finance`, `programs`, `public`, dan `reviews` masih dalam antrean audit, perapihan, dan penyambungan penuh ke frontend serta backend.

Langkah teknis penyambungan ke backend:

1. Samakan kontrak login dengan FS-1 (endpoint, bentuk respons, kode error).
2. Sesuaikan `src/services/auth/apiAuthService.ts`. Asumsi awal: `POST /auth/login` mengembalikan `access_token`, `expires_in`, dan `user { id, email, full_name, role }`.
3. Ubah `.env`: `VITE_AUTH_MODE=api` dan `VITE_API_URL=...`.
4. Untuk Supabase Auth: panggil `supabase.auth.signInWithPassword`, lalu ambil `role` dari tabel `profiles` dan petakan ke `Session`. Antarmuka `AuthService` tidak perlu berubah.
5. Kirim `Authorization: Bearer <accessToken>` di setiap request API (buat satu klien fetch bersama).

## Catatan keamanan

- **Pembatasan di frontend hanya soal tampilan.** Penegakan akses sebenarnya harus di backend (RBAC) dan RLS database, Pengguna yang mengubah isi localStorage tetap tidak boleh bisa membaca atau menulis data.
- Peran harus datang dari server, bukan dari token yang dibuat klien.
- Sesi disimpan di `localStorage` agar sederhana untuk prototipe. Untuk produksi, pertimbangkan cookie `httpOnly` dari backend.
- Jangan commit berkas `.env`.

## Layanan AI

Frontend hanya memanggil backend Express (`VITE_API_URL`), tidak pernah memanggil layanan AI (FastAPI) langsung.

| Fitur               | Endpoint backend                 | Tempat di frontend                                                                                                                  |
| ------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Tanya jawab program | `POST /ai/faq`                   | `src/pages/AiAssistantPage.tsx`                                                                                                     |
| Rekomendasi level   | `POST /ai/predict-level` (admin) | `src/components/ai/LevelRecommendation.tsx`, saat ini di halaman Asisten AI untuk uji coba. Pindahkan ke form pre-test siswa nanti. |

Klien ada di `src/services/ai/aiService.ts`. Dalam mode `mock`, jawabannya tiruan. Modul backend yang melayani endpoint ini ada di `haoxing-backend-ai-module`.
