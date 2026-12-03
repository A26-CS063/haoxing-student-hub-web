import { Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { ImageField } from "@/components/ImageField";
import { Button } from "@/components/ui/button";
import { useCms } from "@/context/CmsContext";
import { DEFAULT_CMS_CONTENT } from "@/services/cms/cmsService";
import type { BenefitIconKey, SiteContent } from "@/types/cms";

type TabKey =
  | "hero"
  | "benefits"
  | "programs"
  | "opportunity"
  | "tutors"
  | "testimonials"
  | "contact";

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "hero", label: "Hero & Gambar" },
  { key: "benefits", label: "Keunggulan" },
  { key: "programs", label: "Program" },
  { key: "opportunity", label: "Banner Peluang" },
  { key: "tutors", label: "Laoshi / Tutor" },
  { key: "testimonials", label: "Testimoni" },
  { key: "contact", label: "Kontak" },
];

export default function AdminCmsPage() {
  const {
    content,
    loading,
    saving,
    updateLocalContent,
    persistContent,
    resetToEmpty,
  } = useCms();
  const [activeTab, setActiveTab] = useState<TabKey>("hero");
  const [draft, setDraft] = useState<SiteContent>(DEFAULT_CMS_CONTENT);
  const [hydrated, setHydrated] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !hydrated) {
      setDraft(content);
      setHydrated(true);
    }
  }, [content, loading, hydrated]);

  const syncDraft = (updater: (prev: SiteContent) => SiteContent) => {
    setStatusMsg(null);
    setDraft((prev) => {
      const next = updater(prev);
      updateLocalContent(next);
      return next;
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    await persistContent(draft);
    setStatusMsg("Konten berhasil disimpan.");
  };

  const handleReset = () => {
    setStatusMsg(null);
    resetToEmpty();
    setDraft(DEFAULT_CMS_CONTENT);
    setStatusMsg("Konten dikosongkan ke default awal.");
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-12 text-sm text-muted-foreground">
        Memuat data konten...
      </div>
    );
  }

  const stats = draft.hero.stats ?? [];
  const floatingBadge = draft.hero.floatingBadge ?? { title: "", subtitle: "" };
  const benefits = draft.benefits ?? [];
  const opportunity = draft.opportunity ?? {
    badge: "",
    title: "",
    description: "",
    ctaLabel: "",
  };
  const testimonials = draft.testimonials ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="font-heading text-3xl font-semibold text-primary">
            Dashboard CMS Landing Page
          </h1>
          <p className="text-sm text-muted-foreground">
            Ubah teks, daftar item, dan gambar di sisi front-end sebelum disinkronkan ke backend.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            disabled={saving}
            className="rounded-full px-4 font-semibold"
          >
            <RotateCcw className="mr-1.5 size-4" />
            Kosongkan
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="rounded-full px-6 font-bold"
          >
            <Save className="mr-1.5 size-4" />
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-2xl border bg-brand-beige/60 px-4 py-3 text-sm font-semibold text-primary">
          {statusMsg}
        </div>
      )}

      {/* Navigasi Tab */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
              activeTab === t.key
                ? "bg-primary text-primary-foreground"
                : "border bg-card text-primary hover:bg-muted"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSave} className="space-y-8 rounded-3xl border bg-card p-6">
        {/* TAB 1: HERO */}
        {activeTab === "hero" && (
          <div className="space-y-6">
            <h2 className="font-heading text-xl font-semibold text-primary">
              Bagian Hero & Visual
            </h2>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-primary">Judul Utama (H1)</label>
                <input
                  type="text"
                  value={draft.hero.title}
                  onChange={(e) =>
                    syncDraft((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, title: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border bg-background px-3.5 py-2 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-primary">Label Tombol Utama</label>
                <input
                  type="text"
                  value={draft.hero.ctaLabel ?? ""}
                  onChange={(e) =>
                    syncDraft((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, ctaLabel: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border bg-background px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-primary">Subtitle / Deskripsi</label>
              <textarea
                rows={3}
                value={draft.hero.subtitle ?? ""}
                onChange={(e) =>
                  syncDraft((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, subtitle: e.target.value },
                  }))
                }
                className="w-full rounded-xl border bg-background px-3.5 py-2 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-primary">
                Highlights (pisahkan dengan koma)
              </label>
              <input
                type="text"
                value={draft.hero.highlights.join(", ")}
                onChange={(e) => {
                  const list = e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  syncDraft((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, highlights: list },
                  }));
                }}
                className="w-full rounded-xl border bg-background px-3.5 py-2 text-sm"
              />
            </div>

            <ImageField
              label="Gambar Hero"
              value={draft.hero.imageUrl}
              onChange={(nextUrl) =>
                syncDraft((prev) => ({
                  ...prev,
                  hero: { ...prev.hero, imageUrl: nextUrl },
                }))
              }
            />

            {/* Floating Badge */}
            <div className="grid gap-4 rounded-2xl border p-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-primary">Judul Badge Melayang</label>
                <input
                  type="text"
                  value={floatingBadge.title}
                  onChange={(e) =>
                    syncDraft((prev) => ({
                      ...prev,
                      hero: {
                        ...prev.hero,
                        floatingBadge: {
                          ...floatingBadge,
                          title: e.target.value,
                        },
                      },
                    }))
                  }
                  className="w-full rounded-xl border bg-background px-3.5 py-2 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-primary">Subjudul Badge Melayang</label>
                <input
                  type="text"
                  value={floatingBadge.subtitle}
                  onChange={(e) =>
                    syncDraft((prev) => ({
                      ...prev,
                      hero: {
                        ...prev.hero,
                        floatingBadge: {
                          ...floatingBadge,
                          subtitle: e.target.value,
                        },
                      },
                    }))
                  }
                  className="w-full rounded-xl border bg-background px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            {/* Statistik Hero */}
            <div className="space-y-3 border-t pt-5">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-semibold text-primary">
                  Statistik Hero
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() =>
                    syncDraft((prev) => ({
                      ...prev,
                      hero: {
                        ...prev.hero,
                        stats: [
                          ...(prev.hero.stats ?? []),
                          { id: `stat-${Date.now()}`, value: "", label: "" },
                        ],
                      },
                    }))
                  }
                >
                  <Plus className="mr-1 size-4" /> Tambah Stat
                </Button>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                {stats.map((st) => (
                  <div key={st.id} className="space-y-2 rounded-2xl border p-4">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          syncDraft((prev) => ({
                            ...prev,
                            hero: {
                              ...prev.hero,
                              stats: (prev.hero.stats ?? []).filter(
                                (item) => item.id !== st.id,
                              ),
                            },
                          }))
                        }
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="Nilai"
                      value={st.value}
                      onChange={(e) => {
                        const value = e.target.value;
                        syncDraft((prev) => ({
                          ...prev,
                          hero: {
                            ...prev.hero,
                            stats: (prev.hero.stats ?? []).map((item) =>
                              item.id === st.id ? { ...item, value } : item,
                            ),
                          },
                        }));
                      }}
                      className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Label"
                      value={st.label}
                      onChange={(e) => {
                        const label = e.target.value;
                        syncDraft((prev) => ({
                          ...prev,
                          hero: {
                            ...prev.hero,
                            stats: (prev.hero.stats ?? []).map((item) =>
                              item.id === st.id ? { ...item, label } : item,
                            ),
                          },
                        }));
                      }}
                      className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: KEUNGGULAN */}
        {activeTab === "benefits" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-xl font-semibold text-primary">
                Daftar Keunggulan
              </h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() =>
                  syncDraft((prev) => ({
                    ...prev,
                    benefits: [
                      ...(prev.benefits ?? []),
                      {
                        id: `ben-${Date.now()}`,
                        icon: "book",
                        title: "",
                        description: "",
                      },
                    ],
                  }))
                }
              >
                <Plus className="mr-1 size-4" /> Tambah Keunggulan
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {benefits.map((b) => (
                <div key={b.id} className="space-y-2.5 rounded-2xl border p-4">
                  <div className="flex items-center justify-between">
                    <select
                      value={b.icon}
                      onChange={(e) => {
                        const icon = e.target.value as BenefitIconKey;
                        syncDraft((prev) => ({
                          ...prev,
                          benefits: (prev.benefits ?? []).map((item) =>
                            item.id === b.id ? { ...item, icon } : item,
                          ),
                        }));
                      }}
                      className="rounded-lg border bg-background px-2.5 py-1.5 text-xs"
                    >
                      <option value="users">Ikon Kelas</option>
                      <option value="clock">Ikon Jadwal</option>
                      <option value="book">Ikon Kurikulum</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        syncDraft((prev) => ({
                          ...prev,
                          benefits: (prev.benefits ?? []).filter(
                            (item) => item.id !== b.id,
                          ),
                        }))
                      }
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Judul keunggulan"
                    value={b.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      syncDraft((prev) => ({
                        ...prev,
                        benefits: (prev.benefits ?? []).map((item) =>
                          item.id === b.id ? { ...item, title } : item,
                        ),
                      }));
                    }}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  />
                  <textarea
                    rows={3}
                    placeholder="Deskripsi"
                    value={b.description}
                    onChange={(e) => {
                      const description = e.target.value;
                      syncDraft((prev) => ({
                        ...prev,
                        benefits: (prev.benefits ?? []).map((item) =>
                          item.id === b.id ? { ...item, description } : item,
                        ),
                      }));
                    }}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: PROGRAM */}
        {activeTab === "programs" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-xl font-semibold text-primary">
                Program Kelas
              </h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() =>
                  syncDraft((prev) => ({
                    ...prev,
                    programs: [
                      ...prev.programs,
                      {
                        id: `prog-${Date.now()}`,
                        name: "",
                        tag: "",
                        description: "",
                        imageUrl: "",
                        features: [],
                        priceLabel: "",
                        priceNote: "",
                      },
                    ],
                  }))
                }
              >
                <Plus className="mr-1 size-4" /> Tambah Program
              </Button>
            </div>

            <div className="space-y-4">
              {draft.programs.map((p) => (
                <div key={p.id} className="space-y-3 rounded-2xl border p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-muted-foreground">
                      ID: {p.id}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        syncDraft((prev) => ({
                          ...prev,
                          programs: prev.programs.filter((item) => item.id !== p.id),
                        }))
                      }
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <input
                      type="text"
                      placeholder="Nama Program"
                      value={p.name}
                      onChange={(e) => {
                        const name = e.target.value;
                        syncDraft((prev) => ({
                          ...prev,
                          programs: prev.programs.map((item) =>
                            item.id === p.id ? { ...item, name } : item,
                          ),
                        }));
                      }}
                      className="rounded-lg border bg-background px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Tag / Kategori"
                      value={p.tag ?? ""}
                      onChange={(e) => {
                        const tag = e.target.value;
                        syncDraft((prev) => ({
                          ...prev,
                          programs: prev.programs.map((item) =>
                            item.id === p.id ? { ...item, tag } : item,
                          ),
                        }));
                      }}
                      className="rounded-lg border bg-background px-3 py-2 text-sm"
                    />
                  </div>

                  <ImageField
                    label="Gambar Program (Opsional)"
                    value={p.imageUrl}
                    onChange={(nextUrl) =>
                      syncDraft((prev) => ({
                        ...prev,
                        programs: prev.programs.map((item) =>
                          item.id === p.id ? { ...item, imageUrl: nextUrl } : item,
                        ),
                      }))
                    }
                  />

                  <textarea
                    rows={2}
                    placeholder="Deskripsi program"
                    value={p.description ?? ""}
                    onChange={(e) => {
                      const description = e.target.value;
                      syncDraft((prev) => ({
                        ...prev,
                        programs: prev.programs.map((item) =>
                          item.id === p.id ? { ...item, description } : item,
                        ),
                      }));
                    }}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  />

                  <input
                    type="text"
                    placeholder="Poin fitur (pisahkan dengan koma)"
                    value={p.features.join(", ")}
                    onChange={(e) => {
                      const features = e.target.value
                        .split(",")
                        .map((f) => f.trim())
                        .filter(Boolean);
                      syncDraft((prev) => ({
                        ...prev,
                        programs: prev.programs.map((item) =>
                          item.id === p.id ? { ...item, features } : item,
                        ),
                      }));
                    }}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  />

                  <div className="grid gap-3 md:grid-cols-2">
                    <input
                      type="text"
                      placeholder="Label Harga"
                      value={p.priceLabel ?? ""}
                      onChange={(e) => {
                        const priceLabel = e.target.value;
                        syncDraft((prev) => ({
                          ...prev,
                          programs: prev.programs.map((item) =>
                            item.id === p.id ? { ...item, priceLabel } : item,
                          ),
                        }));
                      }}
                      className="rounded-lg border bg-background px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Catatan Harga"
                      value={p.priceNote ?? ""}
                      onChange={(e) => {
                        const priceNote = e.target.value;
                        syncDraft((prev) => ({
                          ...prev,
                          programs: prev.programs.map((item) =>
                            item.id === p.id ? { ...item, priceNote } : item,
                          ),
                        }));
                      }}
                      className="rounded-lg border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: BANNER PELUANG */}
        {activeTab === "opportunity" && (
          <div className="space-y-4">
            <h2 className="font-heading text-xl font-semibold text-primary">
              Banner Peluang Belajar
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              <input
                type="text"
                placeholder="Badge"
                value={opportunity.badge}
                onChange={(e) =>
                  syncDraft((prev) => ({
                    ...prev,
                    opportunity: { ...opportunity, badge: e.target.value },
                  }))
                }
                className="rounded-lg border bg-background px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Label Tombol CTA"
                value={opportunity.ctaLabel}
                onChange={(e) =>
                  syncDraft((prev) => ({
                    ...prev,
                    opportunity: { ...opportunity, ctaLabel: e.target.value },
                  }))
                }
                className="rounded-lg border bg-background px-3 py-2 text-sm"
              />
            </div>
            <input
              type="text"
              placeholder="Judul Banner"
              value={opportunity.title}
              onChange={(e) =>
                syncDraft((prev) => ({
                  ...prev,
                  opportunity: { ...opportunity, title: e.target.value },
                }))
              }
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              placeholder="Deskripsi"
              value={opportunity.description}
              onChange={(e) =>
                syncDraft((prev) => ({
                  ...prev,
                  opportunity: { ...opportunity, description: e.target.value },
                }))
              }
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
            />
          </div>
        )}

        {/* TAB 5: TUTOR */}
        {activeTab === "tutors" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-xl font-semibold text-primary">
                Profil Laoshi / Tutor
              </h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() =>
                  syncDraft((prev) => ({
                    ...prev,
                    tutors: [
                      ...prev.tutors,
                      {
                        id: `tut-${Date.now()}`,
                        name: "",
                        mode: "online",
                        photoUrl: "",
                        credentials: [],
                      },
                    ],
                  }))
                }
              >
                <Plus className="mr-1 size-4" /> Tambah Tutor
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {draft.tutors.map((t) => (
                <div key={t.id} className="space-y-3 rounded-2xl border p-4">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      placeholder="Nama Tutor"
                      value={t.name}
                      onChange={(e) => {
                        const name = e.target.value;
                        syncDraft((prev) => ({
                          ...prev,
                          tutors: prev.tutors.map((item) =>
                            item.id === t.id ? { ...item, name } : item,
                          ),
                        }));
                      }}
                      className="flex-1 rounded-lg border bg-background px-3 py-2 text-sm"
                    />
                    <select
                      value={t.mode}
                      onChange={(e) => {
                        const mode = e.target.value as "online" | "offline";
                        syncDraft((prev) => ({
                          ...prev,
                          tutors: prev.tutors.map((item) =>
                            item.id === t.id ? { ...item, mode } : item,
                          ),
                        }));
                      }}
                      className="rounded-lg border bg-background px-3 py-2 text-sm"
                    >
                      <option value="online">Online</option>
                      <option value="offline">Offline</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        syncDraft((prev) => ({
                          ...prev,
                          tutors: prev.tutors.filter((item) => item.id !== t.id),
                        }))
                      }
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>

                  <ImageField
                    label="Foto Tutor (Opsional)"
                    value={t.photoUrl}
                    onChange={(nextUrl) =>
                      syncDraft((prev) => ({
                        ...prev,
                        tutors: prev.tutors.map((item) =>
                          item.id === t.id ? { ...item, photoUrl: nextUrl } : item,
                        ),
                      }))
                    }
                  />

                  <input
                    type="text"
                    placeholder="Kredensial / Pengalaman (pisahkan dengan koma)"
                    value={t.credentials.join(", ")}
                    onChange={(e) => {
                      const credentials = e.target.value
                        .split(",")
                        .map((c) => c.trim())
                        .filter(Boolean);
                      syncDraft((prev) => ({
                        ...prev,
                        tutors: prev.tutors.map((item) =>
                          item.id === t.id ? { ...item, credentials } : item,
                        ),
                      }));
                    }}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: TESTIMONI */}
        {activeTab === "testimonials" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-xl font-semibold text-primary">
                Testimoni Siswa
              </h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() =>
                  syncDraft((prev) => ({
                    ...prev,
                    testimonials: [
                      ...(prev.testimonials ?? []),
                      {
                        id: `testi-${Date.now()}`,
                        name: "",
                        role: "",
                        quote: "",
                        avatarUrl: "",
                      },
                    ],
                  }))
                }
              >
                <Plus className="mr-1 size-4" /> Tambah Testimoni
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {testimonials.map((item) => (
                <div key={item.id} className="space-y-2.5 rounded-2xl border p-4">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        syncDraft((prev) => ({
                          ...prev,
                          testimonials: (prev.testimonials ?? []).filter(
                            (t) => t.id !== item.id,
                          ),
                        }))
                      }
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Nama"
                    value={item.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      syncDraft((prev) => ({
                        ...prev,
                        testimonials: (prev.testimonials ?? []).map((t) =>
                          t.id === item.id ? { ...t, name } : t,
                        ),
                      }));
                    }}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Peran / Status"
                    value={item.role}
                    onChange={(e) => {
                      const role = e.target.value;
                      syncDraft((prev) => ({
                        ...prev,
                        testimonials: (prev.testimonials ?? []).map((t) =>
                          t.id === item.id ? { ...t, role } : t,
                        ),
                      }));
                    }}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  />
                  <ImageField
                    label="Foto Siswa (Opsional)"
                    value={item.avatarUrl}
                    onChange={(nextUrl) =>
                      syncDraft((prev) => ({
                        ...prev,
                        testimonials: (prev.testimonials ?? []).map((t) =>
                          t.id === item.id ? { ...t, avatarUrl: nextUrl } : t,
                        ),
                      }))
                    }
                  />
                  <textarea
                    rows={3}
                    placeholder="Isi testimoni"
                    value={item.quote}
                    onChange={(e) => {
                      const quote = e.target.value;
                      syncDraft((prev) => ({
                        ...prev,
                        testimonials: (prev.testimonials ?? []).map((t) =>
                          t.id === item.id ? { ...t, quote } : t,
                        ),
                      }));
                    }}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 7: KONTAK */}
        {activeTab === "contact" && (
          <div className="space-y-4">
            <h2 className="font-heading text-xl font-semibold text-primary">
              Informasi Kontak
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              <input
                type="text"
                placeholder="Alamat"
                value={draft.contact.address ?? ""}
                onChange={(e) =>
                  syncDraft((prev) => ({
                    ...prev,
                    contact: { ...prev.contact, address: e.target.value },
                  }))
                }
                className="rounded-lg border bg-background px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Nomor WhatsApp"
                value={draft.contact.whatsapp ?? ""}
                onChange={(e) =>
                  syncDraft((prev) => ({
                    ...prev,
                    contact: { ...prev.contact, whatsapp: e.target.value },
                  }))
                }
                className="rounded-lg border bg-background px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Username Instagram"
                value={draft.contact.instagram ?? ""}
                onChange={(e) =>
                  syncDraft((prev) => ({
                    ...prev,
                    contact: { ...prev.contact, instagram: e.target.value },
                  }))
                }
                className="rounded-lg border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}
      </form>
    </div>
  );
}