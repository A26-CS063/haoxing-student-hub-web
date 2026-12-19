# Panduan Integrasi CMS Frontend ↔ Backend (`haoxing-core-api`)

Dokumen ini menjelaskan cara frontend (`LandingPage` & portal `AdminCmsPage`) berintegrasi dengan CMS API untuk mengelola seluruh konten dinamis dan upload gambar ke **Cloudinary**.

---

## 1. Daftar Endpoint CMS & Hak Akses (RBAC)

| Method & Endpoint | Akses | Fungsi |
| --- | --- | --- |
| `GET /api/v1/cms/content` | **Publik** (tanpa token) | Mengambil dokumen `SiteContent` (`data: null` jika belum pernah disimpan) |
| `PUT /api/v1/cms/content` | **`admin` & `pemilik`** (`laoshi` → `403`) | Menyimpan/memperbarui seluruh isi `SiteContent` (batas body **500 KB**) |
| `POST /api/v1/cms/image` *(alias: `/api/v1/cms/upload`)* | **`admin` & `pemilik`** (`laoshi` → `403`) | Upload gambar ke Cloudinary (otomatis WebP, maks lebar 1920px, `f_auto,q_auto`) |
| `DELETE /api/v1/cms/image` | **`admin` & `pemilik`** (`laoshi` → `403`) | Menghapus gambar lama di Cloudinary berdasarkan `publicId` atau `imageUrl` |

> **Catatan Menu Program Kelas:** Daftar program pada Landing Page diambil terpisah dari `GET /api/v1/public/programs` dan dikelola lewat `/api/v1/programs`.

---

## 2. Alur Implementasi di Frontend

### A. Muat Konten Awal (`GET /api/v1/cms/content`)
Dipanggil saat `LandingPage` atau `AdminCmsPage` dibuka:
- Jika `res.data === null`, gunakan default fallback konten bawaan frontend.
- Jika `res.data` ada, render ke UI / jadikan initial state form editor.

```ts
export async function fetchCmsContent() {
  const res = await fetch(`${API_BASE_URL}/api/v1/cms/content`);
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Gagal memuat isi website');
  }
  return json.data; // SiteContent | null
}
```

---

### B. Upload Gambar ke Cloudinary (`POST /api/v1/cms/image`)
Dipanggil saat admin/pemilik memilih file gambar di form **Hero**, **Brosur**, **Foto Laoshi**, **Kegiatan**, **Cerita Alumni**, atau **Testimoni**:
- **Content-Type:** `multipart/form-data` *(jangan set header `Content-Type` secara manual saat pakai `FormData`, biarkan browser menambahkan boundary)*.
- **Field file:** `image` (`image/jpeg`, `image/png`, `image/webp`, maks **4 MB**).
- **Field opsional `section`:** menentukan subfolder Cloudinary:
  `'hero' | 'programs' | 'brochures' | 'tutors' | 'activities' | 'alumniStories' | 'testimonials' | 'general'` (default: `'hero'`).
- **Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Gambar berhasil diunggah",
    "data": {
      "imageUrl": "https://res.cloudinary.com/.../f_auto,q_auto/v123/haoxing/cms/brochures/xxx.webp",
      "url": "https://res.cloudinary.com/.../f_auto,q_auto/v123/haoxing/cms/brochures/xxx.webp",
      "publicId": "haoxing/cms/brochures/xxx",
      "format": "webp",
      "bytes": 45210,
      "width": 1200,
      "height": 800
    }
  }
  ```

```ts
export type CmsUploadSection =
  | 'hero'
  | 'programs'
  | 'brochures'
  | 'tutors'
  | 'activities'
  | 'alumniStories'
  | 'testimonials'
  | 'general';

export async function uploadCmsImage(
  accessToken: string,
  file: File,
  section: CmsUploadSection = 'general'
): Promise<{ imageUrl: string; url: string; publicId: string }> {
  const formData = new FormData();
  formData.append('section', section);
  formData.append('image', file);

  const res = await fetch(`${API_BASE_URL}/api/v1/cms/image`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: formData,
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Gagal mengunggah gambar');
  }

  return json.data; // Simpan json.data.imageUrl ke state draf SiteContent
}
```

---

### C. Hapus Gambar Lama di Cloudinary (`DELETE /api/v1/cms/image`) — Opsional
Dipanggil saat admin mengganti atau menghapus item gambar yang sudah terupload ke Cloudinary agar storage tetap bersih:

```ts
export async function deleteCmsImage(
  accessToken: string,
  payload: { publicId?: string; imageUrl?: string }
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/api/v1/cms/image`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Gagal menghapus gambar');
  }
}
```

---

### D. Simpan & Publikasikan Konten (`PUT /api/v1/cms/content`)
Dipanggil saat admin/pemilik klik **Simpan ke Database** setelah selesai mengedit teks/gambar:
- **Header:** `Authorization: Bearer <accessToken>`, `Content-Type: application/json`
- **Batas Body:** Maksimal **500 KB** (`413` jika melebihi).
- **Semua URL gambar** (`imageUrl`, `photoUrl`, `coverImageUrl`, `slides[]`) harus kosong `""`, diawali `https://`, atau diawali `/` (URL `http://`, `data:`, `javascript:` akan ditolak `400`).
- **Semua field teks** harus berupa plain text (tag HTML seperti `<script>` atau `<b>` ditolak `400`).

```ts
export async function saveCmsContent(accessToken: string, content: SiteContentPayload) {
  const res = await fetch(`${API_BASE_URL}/api/v1/cms/content`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(content),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Gagal menyimpan isi website');
  }

  return json.data;
}
```

---

## 3. Struktur Payload `SiteContent` (`PUT /api/v1/cms/content`)

```json
{
  "hero": {
    "eyebrow": "by Haoxing Mandarin Center",
    "title": "Kursus Bahasa Mandarin",
    "subtitle": "Percakapan Real Life China untuk pemula hingga mahir.",
    "ctaLabel": "Daftar via WhatsApp",
    "highlights": ["Online atau Offline", "Cocok untuk Pemula"],
    "imageUrl": "https://res.cloudinary.com/.../hero.webp"
  },
  "brochures": [
    {
      "id": "brosur-1",
      "title": "Brosur Program Haoxing (1)",
      "subtitle": "Ringkasan kelas paket, HSK, Grammar, dan Shuo.",
      "imageUrl": "https://res.cloudinary.com/.../brosur-1.webp",
      "filename": "brosur-haoxing-01.webp"
    }
  ],
  "tutors": [
    {
      "id": "zum",
      "name": "Zum Laoshi",
      "role": "Alumni Sastra Cina Universitas Brawijaya",
      "mode": "offline",
      "photoUrl": "https://res.cloudinary.com/.../tentor-zum.webp",
      "credentials": ["Pengalaman mengajar 1 tahun lebih"]
    }
  ],
  "activities": [
    {
      "id": "kegiatan-1",
      "title": "Kelas Percakapan Interaktif",
      "caption": "Latihan speaking harian bersama Laoshi.",
      "imageUrl": "https://res.cloudinary.com/.../kegiatan-1.webp"
    }
  ],
  "alumniStories": [
    {
      "id": "alumni-diyah",
      "name": "Diyah",
      "achievement": "Lolos Beasiswa Studi ke China",
      "quote": "Belajar dari nol sampai berani ngobrol langsung.",
      "coverImageUrl": "https://res.cloudinary.com/.../alumni-diyah-cover.webp",
      "slides": [
        "https://res.cloudinary.com/.../alumni-diyah-01.webp"
      ]
    }
  ],
  "testimonials": [
    {
      "id": "testimoni-1",
      "name": "Rina",
      "roleOrProgram": "Program HSK 2",
      "quote": "Materinya gampang dipahami dan Laoshi sabar.",
      "imageUrl": "https://res.cloudinary.com/.../testimoni-1.webp"
    }
  ],
  "faqs": [
    {
      "id": "faq-1",
      "question": "Bagaimana cara mendaftar dan menentukan level kelas?",
      "answer": "Calon siswa dapat menghubungi admin melalui WhatsApp untuk konsultasi awal."
    }
  ],
  "contact": {
    "address": "Jl. Anyelir No.8, Tulungrejo, Pare, Kampung Inggris",
    "whatsapp": "0857-8822-4741",
    "instagram": "@haoxingmandarin.center"
  }
}
```
