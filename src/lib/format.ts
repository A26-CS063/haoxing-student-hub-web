const dateFmt = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const numberFmt = new Intl.NumberFormat('id-ID');

export function formatDate(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return dateFmt.format(new Date(y, m - 1, d));
}

export function formatPhone(phone: string): string {
  const d = phone.replace(/\D/g, '');
  if (d.length < 10) return phone;
  return `${d.slice(0, 4)}-${d.slice(4, 8)}-${d.slice(8)}`;
}

export const formatNumber = (n: number) => numberFmt.format(n);
