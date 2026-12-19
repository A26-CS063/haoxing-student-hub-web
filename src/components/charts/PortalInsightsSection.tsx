import { useState } from 'react';
import { Download, Loader2, RefreshCw } from 'lucide-react';

import { AreaTrendChart } from '@/components/charts/AreaTrendChart';
import { ChartCard } from '@/components/charts/ChartCard';
import { DonutChart } from '@/components/charts/DonutChart';
import { GroupedBarChart } from '@/components/charts/GroupedBarChart';
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCompactRupiah } from '@/data/analyticsDummyData';
import { useAnalyticsOverviewQuery, useDownloadDatasetMutation } from '@/hooks/useAnalytics';
import { getErrorMessage } from '@/lib/api/apiError';
import type { AnalyticsPeriodOption } from '@/types/analytics.types';
import type { Role } from '@/types/auth.type';

const TONE_COLOR_MAP: Record<'primary' | 'success' | 'warning' | 'danger' | 'neutral', string> = {
  primary: 'var(--primary)',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  neutral: '#71717a',
};

const PERIOD_OPTIONS: { value: AnalyticsPeriodOption; label: string }[] = [
  { value: '3m', label: '3 Bulan' },
  { value: '6m', label: '6 Bulan' },
  { value: '12m', label: '12 Bulan' },
];

interface PortalInsightsSectionProps {
  role: Role;
}

export function PortalInsightsSection({ role }: PortalInsightsSectionProps) {
  const [period, setPeriod] = useState<AnalyticsPeriodOption>('6m');
  const overviewQuery = useAnalyticsOverviewQuery(period);
  const downloadMutation = useDownloadDatasetMutation();

  const canViewFinanceAndExport = role === 'admin' || role === 'owner';
  const analytics = overviewQuery.data;
  const periodLabel = PERIOD_OPTIONS.find((option) => option.value === period)?.label ?? '6 Bulan';

  const hasFinanceData = Boolean(
    canViewFinanceAndExport &&
      analytics &&
      (analytics.financeCashflow ||
        analytics.financePaymentMethods ||
        analytics.financePaymentKinds ||
        analytics.financeExpenseCategories ||
        analytics.financeRefundSummary ||
        analytics.financeRefundTrends),
  );

  const latestCashflow = analytics?.financeCashflow?.[analytics.financeCashflow.length - 1];
  const validationRate = analytics
    ? Math.round(
        (analytics.assessmentSummary.validatedByLaoshi / Math.max(analytics.assessmentSummary.totalAssessments, 1)) *
          100,
      )
    : 0;

  return (
    <section className="border-t px-6 py-8 md:px-10">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-muted-foreground inline-flex items-center gap-2 font-mono text-xs uppercase">
            <span className="bg-primary size-1.5 rounded-[2px]" aria-hidden="true" />
            Insight &amp; Visualisasi Data
          </span>
          <h2 className="font-heading text-foreground text-xl font-medium tracking-tight md:text-2xl">
            Ringkasan Performa {periodLabel} Terakhir
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-muted/50 inline-flex items-center rounded-lg border p-0.5">
            {PERIOD_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setPeriod(option.value)}
                className={`rounded-md px-2.5 py-1 font-mono text-xs transition-colors ${
                  period === option.value
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {canViewFinanceAndExport && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 rounded-lg font-mono text-xs"
              disabled={downloadMutation.isPending}
              onClick={() => downloadMutation.mutate()}
            >
              {downloadMutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Download className="size-3.5" />
              )}
              Download Dataset (.zip)
            </Button>
          )}
        </div>
      </div>

      {overviewQuery.isLoading ? (
        <div className="grid gap-5 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="bg-card flex flex-col gap-4 border p-5">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-56 w-full" />
            </div>
          ))}
        </div>
      ) : overviewQuery.isError ? (
        <div className="bg-card flex flex-col items-center justify-center gap-3 border px-6 py-10 text-center">
          <p className="text-muted-foreground text-sm">
            {getErrorMessage(overviewQuery.error, 'Gagal memuat data analytics.')}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5 rounded-lg"
            onClick={() => void overviewQuery.refetch()}
          >
            <RefreshCw className="size-3.5" />
            Coba Lagi
          </Button>
        </div>
      ) : analytics ? (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            <ChartCard
              tag="Akademik & Siswa"
              title="Tren Siswa Aktif & Pendaftaran Baru"
              description="Pertumbuhan siswa aktif dibanding pendaftaran baru dan kelulusan per bulan."
              badge={periodLabel}
            >
              <AreaTrendChart
                items={analytics.studentTrends}
                getLabel={(item) => item.label}
                series={[
                  {
                    key: 'activeStudents',
                    label: 'Siswa Aktif',
                    colorClass: 'text-primary',
                    strokeColor: 'var(--primary)',
                    getValue: (item) => item.activeStudents,
                  },
                  {
                    key: 'newEnrollments',
                    label: 'Pendaftaran Baru',
                    colorClass: 'text-emerald-500',
                    strokeColor: '#10b981',
                    getValue: (item) => item.newEnrollments,
                  },
                ]}
                formatValue={(value) => `${value} siswa`}
              />
            </ChartCard>

            {canViewFinanceAndExport && analytics.financeCashflow && (
              <ChartCard
                tag="Keuangan"
                title="Arus Kas Bulanan (Pemasukan vs Pengeluaran)"
                description="Perbandingan total pemasukan dan pengeluaran operasional per bulan."
                badge={
                  latestCashflow
                    ? `Net ${latestCashflow.label}: ${formatCompactRupiah(latestCashflow.netIdr)}`
                    : undefined
                }
              >
                <GroupedBarChart
                  items={analytics.financeCashflow}
                  getLabel={(item) => item.label}
                  series={[
                    {
                      key: 'incomeIdr',
                      label: 'Pemasukan',
                      color: '#10b981',
                      getValue: (item) => item.incomeIdr,
                    },
                    {
                      key: 'expenseIdr',
                      label: 'Pengeluaran',
                      color: 'var(--primary)',
                      getValue: (item) => item.expenseIdr,
                    },
                  ]}
                  formatValue={formatCompactRupiah}
                  formatYAxis={formatCompactRupiah}
                />
              </ChartCard>
            )}

            <ChartCard
              tag="Data Siswa"
              title="Distribusi Status Siswa"
              description="Komposisi status seluruh siswa yang tercatat di sistem."
            >
              <DonutChart
                slices={analytics.studentStatuses.map((item) => ({
                  key: item.key,
                  label: item.label,
                  value: item.count,
                  color: TONE_COLOR_MAP[item.tone],
                }))}
                centerValue={analytics.studentStatuses.reduce((sum, item) => sum + item.count, 0)}
                centerLabel="Total Siswa"
                formatValue={(value) => `${value} siswa`}
              />
            </ChartCard>

            <ChartCard
              tag="Jadwal Kelas"
              title="Okupansi Kuota Kelas Aktif"
              description="Rasio siswa terdaftar terhadap kapasitas maksimal masing-masing kelas."
            >
              <HorizontalBarChart
                unitSuffix="%"
                items={analytics.classOccupancy.map((item) => ({
                  key: item.classId,
                  label: item.className,
                  sublabel: `${item.programName} • ${item.teacherName}`,
                  value: item.occupancyRate,
                  valueLabel: `${item.enrolledCount}/${item.capacity} siswa (${item.occupancyRate}%)`,
                  color: item.occupancyRate >= 95 ? '#ef4444' : item.occupancyRate >= 80 ? '#f59e0b' : 'var(--primary)',
                }))}
              />
            </ChartCard>

            <ChartCard
              tag="Penilaian"
              title="Distribusi Skor Penilaian Siswa"
              description={`Rata-rata skor ${analytics.assessmentSummary.averageScore} • Validasi Laoshi ${validationRate}% (${analytics.assessmentSummary.validatedByLaoshi}/${analytics.assessmentSummary.totalAssessments}).`}
              badge={`Pending: ${analytics.assessmentSummary.pendingValidation}`}
            >
              <GroupedBarChart
                items={analytics.assessmentScoreBuckets}
                getLabel={(item) => item.rangeLabel}
                series={[
                  {
                    key: 'count',
                    label: 'Jumlah Siswa',
                    color: 'var(--primary)',
                    getValue: (item) => item.count,
                  },
                ]}
                formatValue={(value) => `${value} siswa`}
                height={180}
              />
            </ChartCard>

            <ChartCard
              tag="Ulasan Siswa"
              title="Sentimen & Rating Ulasan"
              description={`Rata-rata rating ${analytics.reviewSummary.averageRating}/5 dari ${analytics.reviewSummary.totalReviews} ulasan.`}
              badge={`Rating ${analytics.reviewSummary.averageRating} ★`}
            >
              <DonutChart
                slices={[
                  {
                    key: 'positif',
                    label: 'Positif',
                    value: analytics.reviewSummary.positifCount,
                    color: '#10b981',
                  },
                  {
                    key: 'unlabeled',
                    label: 'Belum Dilabeli',
                    value: analytics.reviewSummary.unlabeledCount,
                    color: '#f59e0b',
                  },
                  {
                    key: 'negatif',
                    label: 'Negatif',
                    value: analytics.reviewSummary.negatifCount,
                    color: '#ef4444',
                  },
                ]}
                centerValue={analytics.reviewSummary.averageRating.toFixed(1)}
                centerLabel="Rata-rata ★"
                formatValue={(value) => `${value} ulasan`}
              />
            </ChartCard>

            {canViewFinanceAndExport && analytics.financePaymentMethods && (
              <ChartCard
                tag="Keuangan"
                title="Metode Pembayaran Siswa"
                description="Proporsi nominal pemasukan siswa berdasarkan kanal pembayaran."
              >
                <DonutChart
                  slices={analytics.financePaymentMethods.map((item) => ({
                    key: item.key,
                    label: item.label,
                    value: item.amountIdr,
                    color: TONE_COLOR_MAP[item.tone],
                  }))}
                  centerValue={formatCompactRupiah(
                    analytics.financePaymentMethods.reduce((sum, item) => sum + item.amountIdr, 0),
                  )}
                  centerLabel="Total Masuk"
                  formatValue={formatCompactRupiah}
                />
              </ChartCard>
            )}

            <ChartCard
              tag="Akademik"
              title="Beban Mengajar Pengajar (Laoshi)"
              description="Jumlah kelas aktif dan total siswa yang dibimbing per Laoshi."
            >
              <HorizontalBarChart
                unitSuffix=" siswa"
                items={analytics.teacherWorkloads.map((teacher) => ({
                  key: teacher.teacherId,
                  label: teacher.teacherName,
                  sublabel: `${teacher.classCount} kelas aktif`,
                  value: teacher.totalStudents,
                  valueLabel: `${teacher.totalStudents} siswa (${teacher.classCount} kelas)`,
                  color: 'var(--primary)',
                }))}
              />
            </ChartCard>
          </div>

          {hasFinanceData && (
            <div className="mt-8 border-t pt-8">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <span className="text-muted-foreground inline-flex items-center gap-2 font-mono text-xs uppercase">
                    <span className="bg-primary size-1.5 rounded-[2px]" aria-hidden="true" />
                    Khusus Admin &amp; Pemilik
                  </span>
                  <h3 className="font-heading text-foreground text-lg font-medium tracking-tight md:text-xl">
                    Insight Keuangan &amp; Pengajuan Refund
                  </h3>
                </div>
                {analytics.financeRefundSummary && (
                  <Badge variant="outline" className="font-mono text-xs font-normal">
                    Total Refund: {formatCompactRupiah(analytics.financeRefundSummary.totalRefundAmountIdr)}
                  </Badge>
                )}
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                {analytics.financeExpenseCategories && (
                  <ChartCard
                    tag="Keuangan"
                    title="Rincian Kategori Pengeluaran"
                    description="Alokasi pengeluaran operasional bulan berjalan per kategori buku kas."
                  >
                    <HorizontalBarChart
                      items={analytics.financeExpenseCategories.map((item) => ({
                        key: item.key,
                        label: item.label,
                        value: Math.round(item.amountIdr / 1_000_000),
                        valueLabel: formatCompactRupiah(item.amountIdr),
                        color: TONE_COLOR_MAP[item.tone],
                      }))}
                      unitSuffix=" jt"
                    />
                  </ChartCard>
                )}

                {analytics.financePaymentKinds && (
                  <ChartCard
                    tag="Keuangan"
                    title="Proporsi DP vs Pelunasan"
                    description="Perbandingan nominal pembayaran uang muka (DP) dan pelunasan kelas."
                  >
                    <DonutChart
                      slices={analytics.financePaymentKinds.map((item) => ({
                        key: item.key,
                        label: item.label,
                        value: item.amountIdr,
                        color: TONE_COLOR_MAP[item.tone],
                      }))}
                      centerValue={formatCompactRupiah(
                        analytics.financePaymentKinds.reduce((sum, item) => sum + item.amountIdr, 0),
                      )}
                      centerLabel="Pembayaran"
                      formatValue={formatCompactRupiah}
                    />
                  </ChartCard>
                )}

                {analytics.financeRefundTrends && (
                  <ChartCard
                    tag="Refund"
                    title="Tren Pengajuan Refund Bulanan"
                    description="Jumlah pengajuan refund yang memenuhi syarat vs ditolak setiap bulan."
                    badge={periodLabel}
                  >
                    <GroupedBarChart
                      items={analytics.financeRefundTrends}
                      getLabel={(item) => item.label}
                      series={[
                        {
                          key: 'eligibleCount',
                          label: 'Memenuhi Syarat (Eligible)',
                          color: '#10b981',
                          getValue: (item) => item.eligibleCount,
                        },
                        {
                          key: 'ineligibleCount',
                          label: 'Tidak Eligible',
                          color: '#ef4444',
                          getValue: (item) => item.ineligibleCount,
                        },
                      ]}
                      formatValue={(value) => `${value} pengajuan`}
                    />
                  </ChartCard>
                )}

                {analytics.financeRefundSummary && (
                  <ChartCard
                    tag="Refund"
                    title="Status Kelayakan Pengajuan Refund"
                    description="Rasio pengajuan refund yang disetujui (belum ikut kelas) vs ditolak."
                    badge={`${analytics.financeRefundSummary.totalRequests} Total`}
                  >
                    <DonutChart
                      slices={[
                        {
                          key: 'eligible',
                          label: 'Memenuhi Syarat (Eligible)',
                          value: analytics.financeRefundSummary.eligibleCount,
                          color: '#10b981',
                        },
                        {
                          key: 'ineligible',
                          label: 'Tidak Eligible',
                          value: analytics.financeRefundSummary.ineligibleCount,
                          color: '#ef4444',
                        },
                      ]}
                      centerValue={analytics.financeRefundSummary.totalRequests}
                      centerLabel="Pengajuan"
                      formatValue={(value) => `${value} pengajuan`}
                    />
                  </ChartCard>
                )}
              </div>
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}
