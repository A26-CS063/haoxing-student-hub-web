import type { SiteContent } from "@/types/cms.types";

/**
 * Isi awal website. Dipakai saat backend/penyimpanan belum berisi apa pun,
 * dan sebagai cadangan jika data gagal dimuat. Sumber: brosur Haoxing dan hasil wawancara.
 * Program ke-2 dan ke-3 adalah kalimat sementara, silakan diubah admin lewat CMS.
 */
export const DEFAULT_CONTENT: SiteContent = {
  hero: {
    eyebrow: "by Haoxing Mandarin Center",
    title: "Kursus Bahasa Mandarin",
    subtitle:
      "Percakapan Real Life China dengan gaya belajar yang lebih menarik, dirancang agar kamu bisa ngomong Mandarin tanpa ribet, bahkan kalau mulai dari nol.",
    ctaLabel: "Daftar via WhatsApp",
    highlights: ["Online atau Offline", "Cocok untuk Pemula", "Mentor Berpengalaman"],
    imageUrl: "",
  },
  programs: [
    {
      id: "level-1-percakapan",
      name: "Level 1 Percakapan Real Life China",
      description: "Ngomong Mandarin tanpa kaku dan ga harus mikir lama.",
      tag: "Kelas Hemat",
      priceLabel: "Rp150.000",
      priceNote: "per 2 minggu, kuota terbatas",
      features: [
        "Percakapan sehari-hari ala orang China",
        "Bukan Mandarin buku",
        "Dipakai buat kerja, jalan, & chat",
        "Latihan speaking tiap pertemuan",
      ],
    },
    {
      id: "persiapan-hsk",
      name: "Persiapan HSK",
      description: "Persiapan ujian HSK/Hanban dengan latihan yang terarah.",
      tag: "",
      priceLabel: "Hubungi admin",
      priceNote: "",
      features: ["Persiapan ujian HSK/Hanban"],
    },
    {
      id: "mandarin-dunia-kerja",
      name: "Mandarin untuk Dunia Kerja",
      description:
        "Meningkatkan kemampuan Mandarin untuk bekerja di perusahaan yang membutuhkannya, seperti industri tambang.",
      tag: "",
      priceLabel: "Hubungi admin",
      priceNote: "",
      features: [],
    },
  ],
  tutors: [
    {
      id: "zum",
      name: "Zum Laoshi",
      mode: "offline",
      credentials: [
        "Alumni Sastra Cina Universitas Brawijaya",
        "Summer Camp Tianjin Foreign Studies University",
        "Pengalaman mengajar 1 tahun lebih",
      ],
    },
    { id: "madan", name: "Madan Laoshi", mode: "offline", credentials: ["Mandarin Translator, Harita Group"] },
    { id: "faiz", name: "Faiz Laoshi", mode: "offline", credentials: ["HSK 4 Certified Mandarin"] },
    {
      id: "neris",
      name: "Neris Laoshi",
      mode: "online",
      credentials: [
        "Buyer Beauty Miniso Indonesia (Mandarin Speaker)",
        "Alumni Sastra Cina Universitas Brawijaya",
        "Exchange Student di National Taiwan University",
      ],
    },
    { id: "anggita", name: "Anggita Laoshi", mode: "online", credentials: ["Mandarin Translator, Sidoarjo"] },
    { id: "yuli", name: "Yuli Laoshi", mode: "online", credentials: ["Asisten Manager (Mandarin Speaker), Jakarta"] },
  ],
  contact: {
    address: "Jl. Anyelir No.8, Tulungrejo, Pare, Kampung Inggris",
    whatsapp: "0857-8822-4741",
    instagram: "@haoxingmandarin.center",
  },
};
