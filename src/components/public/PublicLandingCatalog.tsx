import React, { useMemo, useState } from 'react';
import { usePublicCatalog } from '@/hooks/usePublicCatalog';
import { publicService } from '@/services/public/publicService';

function formatRupiah(value: string | number | null | undefined): string {
  const num = typeof value === 'number' ? value : Number(value ?? 0);
  if (!Number.isFinite(num)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}

export const PublicLandingCatalog: React.FC = () => {
  const programFilter = useMemo(() => ({ isActive: 'true' as const }), []);
  const classFilter = useMemo(() => ({ page: 1, limit: 12 }), []);

  const { programs, classes, loading, error, reload } = usePublicCatalog(
    programFilter,
    classFilter
  );

  // Form tanya FAQ publik
  const [question, setQuestion] = useState('');
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [submittingFaq, setSubmittingFaq] = useState(false);
  const [faqSuccess, setFaqSuccess] = useState<string | null>(null);
  const [faqError, setFaqError] = useState<string | null>(null);

  const handleAskFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;

    setSubmittingFaq(true);
    setFaqError(null);
    setFaqSuccess(null);

    try {
      await publicService.askFaq({
        question: question.trim(),
        ...(senderName.trim() ? { name: senderName.trim() } : {}),
        ...(senderEmail.trim() ? { email: senderEmail.trim() } : {}),
      });
      setQuestion('');
      setFaqSuccess('Pertanyaan berhasil dikirim. Tim kami akan segera menindaklanjuti.');
    } catch (err) {
      setFaqError(
        err instanceof Error ? err.message : 'Gagal mengirim pertanyaan FAQ'
      );
    } finally {
      setSubmittingFaq(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-7xl space-y-10 px-4 py-10">
      {/* Katalog Program Aktif */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Program Kursus Aktif
            </h2>
            <p className="text-sm text-muted-foreground">
              Pilihan program bahasa Mandarin sesuai level dan kebutuhan belajar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void reload()}
            className="rounded-lg border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted/50"
          >
            Segarkan Katalog
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-40 animate-pulse rounded-xl border bg-muted/30 p-5"
              />
            ))}
          </div>
        ) : programs.length === 0 ? (
          <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
            Belum ada program aktif yang tersedia saat ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {programs.map((prog) => (
              <div
                key={prog.programId}
                className="flex flex-col justify-between rounded-xl border bg-card p-5 shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                      {prog.levelCode}
                    </span>
                    <span className="text-xs text-muted-foreground">{prog.programType}</span>
                  </div>
                  <h3 className="text-base font-semibold text-foreground">
                    {prog.programName}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Mode: {prog.availableModes} · {prog.sessionCount} pertemuan
                    {prog.requiresPretest ? ' · Perlu Pre-test' : ''}
                  </p>
                </div>

                <div className="mt-4 border-t pt-3 text-base font-bold tabular-nums text-foreground">
                  {formatRupiah(prog.priceIdr)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Jadwal Kelas Aktif */}
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Jadwal Kelas Tersedia
          </h2>
          <p className="text-sm text-muted-foreground">
            Pantau jam belajar, pengajar, dan ketersediaan kuota kelas.
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="p-3">Program & Kelompok</th>
                <th className="p-3">Periode</th>
                <th className="p-3">Jam</th>
                <th className="p-3">Pengajar</th>
                <th className="p-3">Kuota</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-5 text-center text-muted-foreground">
                    Memuat jadwal kelas...
                  </td>
                </tr>
              ) : classes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-5 text-center text-muted-foreground">
                    Belum ada jadwal kelas aktif.
                  </td>
                </tr>
              ) : (
                classes.map((cls) => (
                  <tr key={cls.classId} className="hover:bg-muted/20">
                    <td className="p-3">
                      <div className="font-medium text-foreground">
                        {cls.program.programName}
                      </div>
                      <div className="text-xs text-muted-foreground">{cls.groupName}</div>
                    </td>
                    <td className="p-3 text-muted-foreground">{cls.period.month}</td>
                    <td className="p-3 tabular-nums text-foreground">
                      {cls.startTime} – {cls.endTime}
                    </td>
                    <td className="p-3 text-foreground">{cls.teacher.name}</td>
                    <td className="p-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          cls.isFull
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {cls.isFull ? 'Penuh' : `Sisa ${cls.remainingQuota}`}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Form Tanya FAQ Publik */}
      <div className="rounded-xl border bg-card p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-foreground">Punya Pertanyaan?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Kirim pertanyaan seputar program, jadwal, atau pendaftaran.
        </p>

        <form onSubmit={(e) => void handleAskFaq(e)} className="mt-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Nama Anda (opsional)"
              className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
            />
            <input
              type="email"
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
              placeholder="Email Anda (opsional)"
              className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          <textarea
            required
            rows={3}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Tulis pertanyaan Anda di sini..."
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
          />

          {faqError && <p className="text-xs font-medium text-destructive">{faqError}</p>}
          {faqSuccess && (
            <p className="text-xs font-medium text-emerald-700">{faqSuccess}</p>
          )}

          <button
            type="submit"
            disabled={submittingFaq}
            className="rounded-lg border border-primary bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
          >
            {submittingFaq ? 'Mengirim...' : 'Kirim Pertanyaan'}
          </button>
        </form>
      </div>
    </section>
  );
};