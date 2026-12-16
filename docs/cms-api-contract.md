# Kontrak API CMS (untuk backend haoxing-core-api)

Frontend mengelola isi landing page sebagai **satu dokumen JSON**. Backend cukup menyimpan dan mengembalikannya.
Format respons mengikuti API yang sudah ada: `{ success, message, data }`.

## Endpoint

| Metode dan alamat         | Akses                    | Fungsi                                   |
| ------------------------- | ------------------------ | ---------------------------------------- |
| `GET /api/v1/cms/content` | **Publik** (tanpa login) | Mengambil isi website untuk landing page |
| `PUT /api/v1/cms/content` | **Hanya `admin`**        | Mengganti seluruh isi website            |

### GET /api/v1/cms/content

200:

```json
{ "success": true, "message": "Isi website berhasil diambil", "data": { ...SiteContent } }
```

Jika belum pernah disimpan, balas `200` dengan `"data": null`. Frontend memakai isi bawaan.
Saran: header `Cache-Control: public, max-age=60`.

### PUT /api/v1/cms/content

Header `Authorization: Bearer <accessToken>`. Body: `SiteContent` (lihat di bawah).

| Kode      | Keadaan                                                                          |
| --------- | -------------------------------------------------------------------------------- |
| 200       | `{ success: true, message: "Isi website berhasil disimpan", data: SiteContent }` |
| 400 / 422 | Validasi gagal (`message` berisi alasan, boleh `errors[]`)                       |
| 401       | Token tidak ada atau kedaluwarsa                                                 |
| 403       | Peran bukan `admin` (**pemilik harus ditolak**)                                  |
| 413       | Body lebih dari 100 KB                                                           |

## Bentuk data `SiteContent`

```json
{
  "hero": {
    "eyebrow": "by Haoxing Mandarin Center",
    "title": "Kursus Bahasa Mandarin",
    "subtitle": "Percakapan Real Life China ...",
    "ctaLabel": "Daftar via WhatsApp",
    "highlights": ["Online atau Offline", "Cocok untuk Pemula"],
    "imageUrl": ""
  },
  "programs": [
    {
      "id": "level-1-percakapan",
      "name": "Level 1 Percakapan Real Life China",
      "description": "...",
      "tag": "Kelas Hemat",
      "priceLabel": "Rp150.000",
      "priceNote": "per 2 minggu, kuota terbatas",
      "features": ["Bukan Mandarin buku"]
    }
  ],
  "tutors": [
    {
      "id": "zum",
      "name": "Zum Laoshi",
      "mode": "offline",
      "credentials": ["Alumni Sastra Cina ..."]
    }
  ],
  "contact": {
    "address": "Jl. Anyelir No.8, Tulungrejo, Pare, Kampung Inggris",
    "whatsapp": "0857-8822-4741",
    "instagram": "@haoxingmandarin.center"
  }
}
```

## Aturan validasi (samakan dengan frontend)

| Bidang                      | Aturan                                                                                                                                                         |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hero.title`                | wajib, maks 80 karakter                                                                                                                                        |
| `hero.eyebrow` / `ctaLabel` | maks 80 / 40                                                                                                                                                   |
| `hero.subtitle`             | maks 400                                                                                                                                                       |
| `hero.highlights`           | maks 5 item, tiap item maks 40                                                                                                                                 |
| `hero.imageUrl`             | kosong, atau diawali `https://`, atau diawali `/`. **Tolak `javascript:`, `data:`, dan `http://`**                                                             |
| `programs`                  | maks 12; `name` wajib (maks 80); `description` maks 300; `tag` maks 30; `priceLabel` maks 40; `priceNote` maks 80; `features` maks 10 item, tiap item maks 120 |
| `tutors`                    | maks 24; `name` wajib (maks 80); `mode` hanya `online` atau `offline`; `credentials` maks 6 item, tiap item maks 120                                           |
| `contact.whatsapp`          | wajib, 9 sampai 15 digit setelah karakter selain angka dibuang                                                                                                 |
| `contact.instagram`         | kosong, atau `@nama` / `nama` (huruf, angka, titik, garis bawah, maks 30)                                                                                      |
| Umum                        | Semua nilai adalah **teks biasa, bukan HTML**. Tolak field yang tidak dikenal. Maks body 100 KB                                                                |

## Penyimpanan yang disarankan (Prisma)

```prisma
model SiteContent {
  id        String   @id @default("main")   // satu baris saja
  data      Json
  updatedAt DateTime @updatedAt
  updatedBy String?                          // id admin yang terakhir menyimpan
}
```

`PUT` melakukan `upsert` pada `id = "main"`.

## Catatan keamanan

- Peran dibaca dari token di server. Jangan percaya data dari body.
- `GET` publik sehingga harus tahan terhadap permintaan banyak (rate limit yang sudah ada cukup, cache disarankan).
- Isi disimpan sebagai teks dan dirender frontend sebagai teks. Jangan ubah menjadi HTML.
- Opsional: simpan riwayat versi (tabel terpisah) agar admin bisa mengembalikan isi sebelumnya.
