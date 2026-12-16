import {
  LEDGER_CATEGORY_LABELS,
  PAYMENT_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
  TRANSACTION_TYPE_LABELS,
  type FinancePrintReportPayload,
  type PaymentKindType,
  type PaymentMethodType,
} from '@/types/finance.types';

// Escape teks supaya aman disisipkan ke HTML
function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Escape teks untuk dipakai di dalam string CSS (misal isi footer halaman)
function escapeCssString(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/</g, '\\3C ')
    .replace(/[\r\n]+/g, ' ');
}

// Format angka jadi Rupiah (tanpa desimal)
function formatRupiah(value: string | number | null | undefined): string {
  const numeric = typeof value === 'number' ? value : Number(value ?? 0);
  if (!Number.isFinite(numeric)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(numeric);
}

// Format tanggal & jam bahasa Indonesia
function formatDateTime(isoString: string | null | undefined): string {
  if (!isoString) return '-';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(parsed);
}

// Teks periode laporan
function formatPeriodLabel(report: FinancePrintReportPayload): string {
  const { startDate, endDate, month, year } = report.period;
  if (startDate && endDate) {
    return startDate === endDate ? startDate : `${startDate} s/d ${endDate}`;
  }
  if (month) return `Bulan ${month}`;
  if (year) return `Tahun ${year}`;
  return 'Semua Periode';
}

export function buildPrintReportHtml(report: FinancePrintReportPayload, logoUrl: string): string {
  // Arus kas bersih sebagai angka (untuk menentukan warna merah kalau negatif)
  const netCashflow = Number(report.summary.netCashflowIdr ?? 0);
  const institutionName = report.institution.name || 'Haoxing Mandarin Center';

  // Baris tabel ringkasan kategori
  const categoryRows = report.categoryBreakdown
    .map(
      (item) => `
        <tr>
          <td>${escapeHtml(LEDGER_CATEGORY_LABELS[item.category] ?? item.category)}</td>
          <td class="num">${escapeHtml(formatRupiah(item.incomeIdr))}</td>
          <td class="num">${escapeHtml(formatRupiah(item.expenseIdr))}</td>
          <td class="num">${escapeHtml(item.transactionCount)}</td>
        </tr>`,
    )
    .join('');

  // Baris metode pembayaran siswa (transfer, QRIS, tunai)
  const paymentMethodRows = (['transfer', 'qris', 'tunai'] as PaymentMethodType[])
    .map((method) => {
      const stat = report.paymentsBreakdown.byMethod[method];
      return `
        <tr>
          <td>${escapeHtml(PAYMENT_METHOD_LABELS[method])}</td>
          <td class="num">${escapeHtml(stat?.count ?? 0)}</td>
          <td class="num">${escapeHtml(formatRupiah(stat?.amountIdr))}</td>
        </tr>`;
    })
    .join('');

  // Baris jenis pembayaran (DP, pelunasan)
  const paymentKindRows = (['dp', 'pelunasan'] as PaymentKindType[])
    .map((kind) => {
      const stat = report.paymentsBreakdown.byKind[kind];
      return `
        <tr>
          <td>${escapeHtml(PAYMENT_KIND_LABELS[kind])}</td>
          <td class="num">${escapeHtml(stat?.count ?? 0)}</td>
          <td class="num">${escapeHtml(formatRupiah(stat?.amountIdr))}</td>
        </tr>`;
    })
    .join('');

  // Baris mutasi: nominal masuk ke kolom Pemasukan atau Pengeluaran (gaya mutasi rekening)
  const transactionRows =
    report.transactions.length > 0
      ? report.transactions
          .map((tx) => {
            const isIncome = tx.txType === 'masuk';
            const amount = escapeHtml(formatRupiah(tx.amountIdr));
            return `
        <tr>
          <td class="mono">${escapeHtml(tx.txDate?.slice(0, 10) || '-')}</td>
          <td class="mono">${escapeHtml(tx.txId)}</td>
          <td>${escapeHtml(TRANSACTION_TYPE_LABELS[tx.txType] ?? tx.txType)}</td>
          <td>${escapeHtml(LEDGER_CATEGORY_LABELS[tx.category] ?? tx.category)}</td>
          <td>${escapeHtml(tx.description || '-')}</td>
          <td class="num">${isIncome ? amount : ''}</td>
          <td class="num">${isIncome ? '' : amount}</td>
        </tr>`;
          })
          .join('')
      : `<tr><td colspan="7" class="empty">Tidak ada transaksi pada periode ini.</td></tr>`;

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(report.title || 'Laporan Keuangan Haoxing')}</title>
  <style>
    /* Halaman A4 dengan footer otomatis: nama lembaga di kiri, nomor halaman di kanan */
    @page {
      size: A4;
      margin: 16mm 14mm 20mm 14mm;
      @bottom-left {
        content: "${escapeCssString(institutionName)}";
        font-family: Arial, Helvetica, sans-serif;
        font-size: 8.5px;
        color: #6b7280;
      }
      @bottom-right {
        content: "Halaman " counter(page) " dari " counter(pages);
        font-family: Arial, Helvetica, sans-serif;
        font-size: 8.5px;
        color: #6b7280;
      }
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      font-family: Arial, Helvetica, "Segoe UI", sans-serif;
      color: #111827;
      background: #ffffff;
      font-size: 10.5px;
      line-height: 1.45;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    /* Tampilan layar (pratinjau): kertas putih di atas latar abu-abu */
    @media screen {
      body {
        padding: 24px;
        background: #e5e7eb;
      }
      .doc {
        background: #ffffff;
        padding: 28px 32px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
      }
    }
    .doc {
      max-width: 900px;
      margin: 0 auto;
    }

    /* ===== Kop surat ===== */
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
      padding-bottom: 12px;
      border-bottom: 2px solid #54131e;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .brand img {
      height: 40px;
      width: auto;
      object-fit: contain;
    }
    .brand h1 {
      margin: 0;
      font-size: 14px;
      font-weight: 700;
      color: #111827;
    }
    .brand p {
      margin: 2px 0 0;
      font-size: 9.5px;
      color: #6b7280;
      max-width: 320px;
    }
    .doc-title {
      text-align: right;
    }
    .doc-title .label {
      font-size: 9px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #6b7280;
    }
    .doc-title .name {
      margin-top: 2px;
      font-size: 15px;
      font-weight: 700;
      color: #54131e;
    }

    /* ===== Blok informasi (periode, waktu cetak, pencetak) ===== */
    .info {
      display: grid;
      grid-template-columns: 1fr 1fr 1.3fr;
      margin-top: 14px;
      border: 1px solid #d1d5db;
      break-inside: avoid;
    }
    .info > div {
      padding: 8px 12px;
      border-right: 1px solid #d1d5db;
    }
    .info > div:last-child {
      border-right: none;
    }
    .info .k {
      font-size: 8.5px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #6b7280;
    }
    .info .v {
      margin-top: 2px;
      font-size: 10.5px;
      font-weight: 700;
    }

    /* ===== Section & tabel ===== */
    .section {
      margin-top: 18px;
    }
    .section-title {
      margin: 0 0 6px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.07em;
      text-transform: uppercase;
      color: #54131e;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 18px;
      break-inside: avoid;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10px;
    }
    /* Header tabel diulang di tiap halaman saat tabel panjang */
    thead {
      display: table-header-group;
    }
    tfoot {
      display: table-row-group;
    }
    tr {
      break-inside: avoid;
    }
    th {
      padding: 6px 8px;
      text-align: left;
      font-size: 8.5px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: #374151;
      background: #f3f4f6;
      border-top: 1px solid #9ca3af;
      border-bottom: 1px solid #9ca3af;
    }
    td {
      padding: 6px 8px;
      vertical-align: top;
      border-bottom: 1px solid #e5e7eb;
    }
    tbody tr:nth-child(even) td {
      background: #fafafa;
    }
    .num {
      text-align: right;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 9.5px;
      white-space: nowrap;
    }
    .empty {
      padding: 16px;
      text-align: center;
      color: #6b7280;
    }

    /* Tabel label-nilai untuk ringkasan */
    .kv td {
      background: transparent !important;
    }
    .kv td:first-child {
      color: #4b5563;
    }
    .kv td:last-child {
      text-align: right;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .kv tr.total td {
      border-top: 1.5px solid #111827;
      border-bottom: 1.5px solid #111827;
      background: #f3f4f6 !important;
      color: #111827;
      font-weight: 700;
    }
    .negative {
      color: #b91c1c;
    }

    /* Baris total di bawah tabel mutasi */
    tfoot td {
      padding: 7px 8px;
      font-weight: 700;
      background: #f3f4f6;
      border-top: 1.5px solid #111827;
      border-bottom: 1.5px solid #111827;
    }

    /* Lebar kolom tabel mutasi */
    .col-date { width: 11%; }
    .col-code { width: 13%; }
    .col-type { width: 9%; }
    .col-cat { width: 14%; }
    .col-amt { width: 13%; }

    /* ===== Tanda tangan ===== */
    .signatures {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 40px;
      margin-top: 28px;
      break-inside: avoid;
    }
    .sig-box {
      text-align: center;
      font-size: 10px;
      color: #374151;
    }
    .sig-space {
      height: 54px;
      margin: 0 28px 6px;
      border-bottom: 1px solid #6b7280;
    }

    /* ===== Catatan kaki dokumen ===== */
    .note {
      margin-top: 18px;
      padding-top: 8px;
      border-top: 1px solid #e5e7eb;
      font-size: 8.5px;
      color: #6b7280;
    }
  </style>
</head>
<body>
  <div class="doc">
    <!-- Kop surat: logo & identitas lembaga di kiri, judul laporan di kanan -->
    <header class="header">
      <div class="brand">
        <img src="${escapeHtml(logoUrl)}" alt="Logo Haoxing Mandarin Center" />
        <div>
          <h1>${escapeHtml(institutionName)}</h1>
          <p>${escapeHtml(report.institution.address || '')}</p>
        </div>
      </div>
      <div class="doc-title">
        <div class="label">Dokumen</div>
        <div class="name">${escapeHtml(report.title || 'Laporan Keuangan')}</div>
      </div>
    </header>

    <!-- Informasi laporan -->
    <section class="info">
      <div>
        <div class="k">Periode</div>
        <div class="v">${escapeHtml(formatPeriodLabel(report))}</div>
      </div>
      <div>
        <div class="k">Dicetak pada</div>
        <div class="v">${escapeHtml(formatDateTime(report.generatedAt))}</div>
      </div>
      <div>
        <div class="k">Dicetak oleh</div>
        <div class="v">${escapeHtml(report.generatedBy?.email || '-')} (${escapeHtml(report.generatedBy?.role || '-')})</div>
      </div>
    </section>

    <!-- Ringkasan keuangan & aktivitas -->
    <section class="section grid-2">
      <div>
        <h2 class="section-title">Ringkasan Keuangan</h2>
        <table class="kv">
          <tbody>
            <tr><td>Total Pemasukan</td><td>${escapeHtml(formatRupiah(report.summary.totalIncomeIdr))}</td></tr>
            <tr><td>Total Pengeluaran</td><td>${escapeHtml(formatRupiah(report.summary.totalExpenseIdr))}</td></tr>
            <tr class="total"><td>Arus Kas Bersih</td><td class="${netCashflow >= 0 ? '' : 'negative'}">${escapeHtml(formatRupiah(report.summary.netCashflowIdr))}</td></tr>
          </tbody>
        </table>
      </div>
      <div>
        <h2 class="section-title">Ringkasan Aktivitas</h2>
        <table class="kv">
          <tbody>
            <tr><td>Jumlah Transaksi</td><td>${escapeHtml(report.summary.transactionCount)}</td></tr>
            <tr><td>Permintaan Refund</td><td>${escapeHtml(report.refundStats.totalRequests)}</td></tr>
            <tr><td>Refund Layak</td><td>${escapeHtml(report.refundStats.eligibleCount)}</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Ringkasan per kategori -->
    <section class="section">
      <h2 class="section-title">Ringkasan Kategori</h2>
      <table>
        <thead>
          <tr>
            <th>Kategori</th>
            <th class="num">Pemasukan</th>
            <th class="num">Pengeluaran</th>
            <th class="num">Transaksi</th>
          </tr>
        </thead>
        <tbody>
          ${categoryRows}
        </tbody>
      </table>
    </section>

    <!-- Pembayaran siswa -->
    <section class="section grid-2">
      <div>
        <h2 class="section-title">Metode Pembayaran Siswa</h2>
        <table>
          <thead>
            <tr><th>Metode</th><th class="num">Jumlah</th><th class="num">Nominal</th></tr>
          </thead>
          <tbody>
            ${paymentMethodRows}
          </tbody>
        </table>
      </div>
      <div>
        <h2 class="section-title">Jenis Pembayaran</h2>
        <table>
          <thead>
            <tr><th>Jenis</th><th class="num">Jumlah</th><th class="num">Nominal</th></tr>
          </thead>
          <tbody>
            ${paymentKindRows}
          </tbody>
        </table>
      </div>
    </section>

    <!-- Rincian mutasi buku kas (kolom pemasukan & pengeluaran terpisah) -->
    <section class="section">
      <h2 class="section-title">Rincian Transaksi Buku Kas (${escapeHtml(report.transactions.length)})</h2>
      <table>
        <thead>
          <tr>
            <th class="col-date">Tanggal</th>
            <th class="col-code">Kode</th>
            <th class="col-type">Tipe</th>
            <th class="col-cat">Kategori</th>
            <th>Keterangan</th>
            <th class="num col-amt">Pemasukan</th>
            <th class="num col-amt">Pengeluaran</th>
          </tr>
        </thead>
        <tbody>
          ${transactionRows}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="5">Total</td>
            <td class="num">${escapeHtml(formatRupiah(report.summary.totalIncomeIdr))}</td>
            <td class="num">${escapeHtml(formatRupiah(report.summary.totalExpenseIdr))}</td>
          </tr>
        </tfoot>
      </table>
    </section>

    <!-- Tanda tangan -->
    <section class="signatures">
      <div class="sig-box">
        <div>${escapeHtml(report.signatureBlock?.preparedByLabel || 'Disiapkan oleh')}</div>
        <div class="sig-space"></div>
        <div>${escapeHtml(report.generatedBy?.email || 'Admin')}</div>
      </div>
      <div class="sig-box">
        <div>${escapeHtml(report.signatureBlock?.approvedByLabel || 'Disetujui oleh')}</div>
        <div class="sig-space"></div>
        <div>Pemilik / Pimpinan</div>
      </div>
    </section>

    <p class="note">Dokumen ini dihasilkan oleh sistem ${escapeHtml(institutionName)} pada ${escapeHtml(formatDateTime(report.generatedAt))}.</p>
  </div>
</body>
</html>`;
}
