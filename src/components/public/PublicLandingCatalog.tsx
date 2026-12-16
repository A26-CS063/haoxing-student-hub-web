import React, { useMemo, useState } from 'react';
import { DataTable, type DataTableColumn } from '@/components/portal/DataTable';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { usePublicCatalog } from '@/hooks/usePublicCatalog';
import { publicService } from '@/services/public/publicService';
import type { PublicClassItem } from '@/types/public.types';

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
  const programFilter = useMemo(
    () => ({
      isActive: 'true' as const,
    }),
    [],
  );
  const classFilter = useMemo(
    () => ({
      page: 1,
      limit: 12,
    }),
    [],
  );

  const { programs, classes, loading, error, reload } = usePublicCatalog(programFilter, classFilter);

  const classColumns = useMemo<DataTableColumn<PublicClassItem>[]>(
    () => [
      {
        key: 'program',
        header: 'Program & Kelompok',
        skeletonWidthClass: 'w-40',
        render: (cls) => (
          <div>
            <div className="text-foreground font-medium">{cls.program.programName}</div>
            <div className="text-muted-foreground text-xs">{cls.groupName}</div>
          </div>
        ),
      },
      {
        key: 'period',
        header: 'Periode',
        skeletonWidthClass: 'w-24',
        render: (cls) => <span className="text-muted-foreground">{cls.period.month}</span>,
      },
      {
        key: 'time',
        header: 'Jam',
        skeletonWidthClass: 'w-28',
        render: (cls) => (
          <span className="text-foreground font-mono text-xs tabular-nums">
            {cls.startTime} – {cls.endTime}
          </span>
        ),
      },
      {
        key: 'teacher',
        header: 'Pengajar',
        skeletonWidthClass: 'w-32',
        render: (cls) => <span className="text-foreground">{cls.teacher.name}</span>,
      },
      {
        key: 'quota',
        header: 'Kuota',
        skeletonWidthClass: 'w-24',
        render: (cls) => (
          <StatusBadge tone={cls.isFull ? 'danger' : 'success'}>
            {cls.isFull ? 'Penuh' : `Sisa ${cls.remainingQuota}`}
          </StatusBadge>
        ),
      },
    ],
    [],
  );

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
        ...(senderName.trim()
          ? {
              name: senderName.trim(),
            }
          : {}),
        ...(senderEmail.trim()
          ? {
              email: senderEmail.trim(),
            }
          : {}),
      });
      setQuestion('');
      setFaqSuccess('Pertanyaan berhasil dikirim. Tim kami akan segera menindaklanjuti.');
    } catch (err) {
      setFaqError(err instanceof Error ? err.message : 'Gagal mengirim pertanyaan FAQ');
    } finally {
      setSubmittingFaq(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-7xl space-y-10 px-4 py-10">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-foreground text-2xl font-semibold tracking-tight">Program Kursus Aktif</h2>
            <p className="text-muted-foreground text-sm">
              Pilihan program bahasa Mandarin sesuai level dan kebutuhan belajar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void reload()}
            className="bg-background text-foreground hover:bg-muted/50 rounded-lg border px-3 py-1.5 text-xs font-medium"
          >
            Segarkan Katalog
          </button>
        </div>

        {error && (
          <div className="border-destructive/30 bg-destructive/10 text-destructive rounded-xl border p-3.5 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-muted/30 h-40 animate-pulse rounded-xl border p-5" />
            ))}
          </div>
        ) : programs.length === 0 ? (
          <div className="bg-card text-muted-foreground rounded-xl border p-6 text-sm">
            Belum ada program aktif yang tersedia saat ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {programs.map((prog) => (
              <div
                key={prog.programId}
                className="bg-card flex flex-col justify-between rounded-xl border p-5 shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="bg-muted text-foreground rounded-full px-2.5 py-0.5 text-xs font-medium">
                      {prog.levelCode}
                    </span>
                    <span className="text-muted-foreground text-xs">{prog.programType}</span>
                  </div>
                  <h3 className="text-foreground text-base font-semibold">{prog.programName}</h3>
                  <p className="text-muted-foreground text-xs">
                    Mode: {prog.availableModes} · {prog.sessionCount} pertemuan
                    {prog.requiresPretest ? ' · Perlu Pre-test' : ''}
                  </p>
                </div>

                <div className="text-foreground mt-4 border-t pt-3 text-base font-bold tabular-nums">
                  {formatRupiah(prog.priceIdr)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div>
          <h2 className="text-foreground text-xl font-semibold tracking-tight">Jadwal Kelas Tersedia</h2>
          <p className="text-muted-foreground text-sm">Pantau jam belajar, pengajar, dan ketersediaan kuota kelas.</p>
        </div>

        <DataTable
          columns={classColumns}
          data={classes}
          getRowKey={(cls) => cls.classId}
          isLoading={loading}
          isError={Boolean(error)}
          errorMessage={error}
          onRetry={() => void reload()}
          emptyMessage="Belum ada jadwal kelas aktif."
        />
      </div>

      <div className="bg-card rounded-xl border p-6 shadow-xs">
        <h2 className="text-foreground text-lg font-semibold">Punya Pertanyaan?</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Kirim pertanyaan seputar program, jadwal, atau pendaftaran.
        </p>

        <form onSubmit={(e) => void handleAskFaq(e)} className="mt-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Nama Anda (opsional)"
              className="bg-background text-foreground rounded-lg border px-3 py-2 text-sm"
            />
            <input
              type="email"
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
              placeholder="Email Anda (opsional)"
              className="bg-background text-foreground rounded-lg border px-3 py-2 text-sm"
            />
          </div>

          <textarea
            required
            rows={3}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Tulis pertanyaan Anda di sini..."
            className="bg-background text-foreground w-full rounded-lg border px-3 py-2 text-sm"
          />

          {faqError && <p className="text-destructive text-xs font-medium">{faqError}</p>}
          {faqSuccess && <p className="text-xs font-medium text-emerald-700">{faqSuccess}</p>}

          <button
            type="submit"
            disabled={submittingFaq}
            className="border-primary bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg border px-4 py-2 text-sm font-medium disabled:opacity-40"
          >
            {submittingFaq ? 'Mengirim...' : 'Kirim Pertanyaan'}
          </button>
        </form>
      </div>
    </section>
  );
};
