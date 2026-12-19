# Kontrak & Kebutuhan API CMS (untuk backend `haoxing-core-api`)

Dokumen ini merangkum seluruh kebutuhan API dan alur (flow) untuk mengelola **semua konten dinamis & gambar Landing Page** melalui menu **Kelola Website (CMS)** di frontend.

---

## 1. Alur Kerja (Flow) Frontend ↔ Backend

1. **Muat Konten Awal (`GET /api/v1/cms/content`)**
   - Saat halaman publik (`LandingPage`) atau portal (`AdminCmsPage`) dibuka, frontend mengambil dokumen JSON `SiteContent`.
   - Jika belum pernah disimpan di database, backend mengembalikan `data: null` (`200 OK`) dan frontend menggunakan konten bawaan.
2. **Ganti / Upload Gambar (`POST /api/v1/cms/image`)**
   - Digunakan untuk mengganti gambar di **Hero**, **Program Kelas**, **Brosur & Banner**, **Foto Laoshi**, **Kegiatan**, **Cover Cerita Alumni**, dan **Testimoni**.
   - Frontend mengirim file via `multipart/form-data` (field `image`).
   - Backend menyimpan file (ke storage/object storage/folder `/uploads/...`) dan mengembalikan URL publik (`imageUrl`).
   - URL tersebut langsung masuk ke state draf `SiteContent` di frontend.
3. **Simpan & Publikasikan (`PUT /api/v1/cms/content`)**
   - Setelah admin/pemilik melihat hasil preview dan klik **Simpan ke Database**, frontend mengirim seluruh dokumen JSON `SiteContent` ke `PUT /api/v1/cms/content`.
   - Backend melakukan validasi dan `upsert` ke database, lalu `LandingPage` otomatis menampilkan konten terbaru.

---

## 2. Daftar Endpoint & RBAC

| Metode & Endpoint | Akses | Fungsi |
| --- | --- | --- |
| `GET /api/v1/cms/content` | **Publik** (tanpa login) | Mengambil seluruh isi Landing Page |
| `PUT /api/v1/cms/content` | **`admin` & `pemilik`** (`laoshi` → `403`) | Menyimpan / memperbarui seluruh isi website |
| `POST /api/v1/cms/image` | **`admin` & `pemilik`** (`laoshi` → `403`) | Mengunggah gambar untuk CMS dan mengembalikan URL |
| `DELETE /api/v1/cms/image` *(opsional)* | **`admin` & `pemilik`** | Menghapus file gambar lama yang tidak lagi dipakai |

---

## 3. Spesifikasi Endpoint Upload Gambar (`POST /api/v1/cms/image`)

- **Content-Type:** `multipart/form-data`
- **Field file:** `image`
- **Batasan file:**
  - Format diizinkan: `image/jpeg`, `image/png`, `image/webp`
  - Ukuran maksimal: **4 MB**

### Response Sukses (`200 OK` / `201 Created`)
```json
{
  "success": true,
  "message": "Gambar berhasil diunggah",
  "data": {
    "imageUrl": "https://api.domain.com/uploads/cms/1734567890-banner.webp",
    "url": "https://api.domain.com/uploads/cms/1734567890-banner.webp"
  }
}
```
> **Catatan Program Kelas:** Seksi **Program Kelas** pada Landing Page sudah mengambil data langsung dari `GET /api/v1/public/programs` dan dikelola lewat CRUD endpoint **`/api/v1/programs`** (`GET`, `POST`, `PATCH`, `DELETE`), sehingga tidak perlu diduplikasi di dalam JSON `SiteContent`.

---

## 4. Spesifikasi `PUT /api/v1/cms/content`

- **Header:** `Authorization: Bearer <accessToken>`
- **Batas Ukuran Body:** Disarankan dinaikkan menjadi **500 KB** (karena kini mencakup 9 seksi Landing Page).

### Kode Status
| Kode | Kondisi |
| --- | --- |
| `200` | `{ "success": true, "message": "Isi website berhasil disimpan", "data": SiteContent }` |
| `400` / `422` | Validasi gagal (`message` + opsional `errors[]`) |
| `401` | Token tidak ada atau kedaluwarsa |
| `403` | Peran bukan `admin` atau `pemilik` |
| `413` | Body melebihi batas maksimal (500 KB) |

---

## 5. Struktur Lengkap `SiteContent` (8 Seksi CMS + Endpoint `/programs` Terpisah)

```json
{
  "hero": {
    "eyebrow": "by Haoxing Mandarin Center",
    "title": "Kursus Bahasa Mandarin",
    "subtitle": "Percakapan Real Life China ...",
    "ctaLabel": "Daftar via WhatsApp",
    "highlights": ["Online atau Offline", "Cocok untuk Pemula"],
    "imageUrl": "https://.../hero.webp"
  },
  "brochures": [
    {
      "id": "brosur-1",
      "title": "Brosur Program Haoxing (1)",
      "subtitle": "Ringkasan kelas paket, HSK, Grammar, dan Shuo.",
      "imageUrl": "https://.../brosur-1.webp",
      "filename": "brosur-haoxing-01.webp"
    }
  ],
  "tutors": [
    {
      "id": "zum",
      "name": "Zum Laoshi",
      "role": "Alumni Sastra Cina Universitas Brawijaya",
      "mode": "offline",
      "photoUrl": "https://.../tentor-zum.webp",
      "credentials": ["Pengalaman mengajar 1 tahun lebih"]
    }
  ],
  "activities": [
    {
      "id": "kegiatan-1",
      "title": "Kelas Percakapan Interaktif",
      "caption": "Latihan speaking harian bersama Laoshi.",
      "imageUrl": "https://.../kegiatan-1.webp"
    }
  ],
  "alumniStories": [
    {
      "id": "alumni-diyah",
      "name": "Diyah",
      "achievement": "Lolos Beasiswa Studi ke China",
      "quote": "Belajar dari nol sampai berani ngobrol langsung.",
      "coverImageUrl": "https://.../alumni-diyah-cover.webp",
      "slides": [
        "https://.../alumni-diyah-01.webp",
        "https://.../alumni-diyah-02.webp"
      ]
    }
  ],
  "testimonials": [
    {
      "id": "testimoni-1",
      "name": "Rina",
      "roleOrProgram": "Program HSK 2",
      "quote": "Materinya gampang dipahami dan Laoshi sabar.",
      "imageUrl": "https://.../testimoni-1.webp"
    }
  ],
  "faqs": [
    {
      "id": "faq-1",
      "question": "Bagaimana cara mendaftar dan menentukan level kelas?",
      "answer": "Calon siswa dapat menghubungi admin melalui WhatsApp untuk konsultasi awal..."
    }
  ],
  "contact": {
    "address": "Jl. Anyelir No.8, Mangunrejo, Tulungrejo, Kec. Pare, Kabupaten Kediri, Jawa Timur 64195",
    "whatsapp": "0857-8822-4741",
    "instagram": "@haoxingmandarin.center",
    "tiktok": "@haoxingmandarin.center"
  }
}
```

---

## 6. Aturan Validasi Backend

| Bidang | Aturan Validasi |
| --- | --- |
| `hero.title` | Wajib, maks 80 karakter |
| `hero.eyebrow` / `ctaLabel` | Opsional, maks 80 / 40 karakter |
| `hero.subtitle` | Opsional, maks 400 karakter |
| `hero.highlights` | Maks 5 item, tiap item maks 40 karakter |
| `programs` | Maks 12 item; `name` wajib (maks 80); `description` maks 300; `features` maks 10 item |
| `brochures` | Maks 12 item; `title` wajib (maks 100); `subtitle` maks 250; `imageUrl` wajib jika ada item |
| `tutors` | Maks 24 item; `name` wajib (maks 80); `role` maks 120; `mode` hanya `online` atau `offline`; `credentials` maks 6 item |
| `activities` | Maks 24 item; `title` wajib (maks 100); `caption` maks 250; `imageUrl` valid |
| `alumniStories` | Maks 12 item; `name` wajib (maks 80); `achievement` maks 120; `quote` maks 400; `slides` maks 12 URL |
| `testimonials` | Maks 24 item; `name` wajib (maks 80); `roleOrProgram` maks 100; `quote` maks 400 |
| `faqs` | Maks 20 item; `question` wajib (maks 200); `answer` wajib (maks 1000) |
| `contact.whatsapp` | Wajib, 9–15 digit angka setelah karakter non-digit dibersihkan |
| `contact.instagram` | Kosong, atau `@nama` / `nama` (maks 30 karakter) |
| `contact.tiktok` | Kosong, atau `@nama` / `nama` (maks 40 karakter) |
| Semua field URL gambar (`imageUrl`, `photoUrl`, `coverImageUrl`, `slides[]`) | Kosong, atau diawali `https://`, atau diawali `/`. **Tolak `javascript:`, `data:`, dan `http://`** |
| Umum | Semua nilai teks disimpan sebagai **plain text**, bukan HTML. |
