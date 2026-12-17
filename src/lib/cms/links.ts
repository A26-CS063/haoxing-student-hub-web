export function toWaLink(
  number: string,
  text = 'Halo Haoxing, saya ingin bertanya tentang kelas Mandarin.',
): string | null {
  let digits = number.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith('8')) digits = `62${digits}`;
  if (digits.length < 9 || digits.length > 15) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function toInstagramLink(handle: string): string | null {
  const h = handle
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^@/, '')
    .replace(/\/+$/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(h) ? `https://www.instagram.com/${h}` : null;
}

export function toTiktokLink(handle: string): string | null {
  const cleanHandle = handle
    .trim()
    .replace(/^https?:\/\/(www\.)?tiktok\.com\/@?/i, '')
    .replace(/^@/, '')
    .replace(/\/+$/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(cleanHandle) ? `https://www.tiktok.com/@${cleanHandle}` : null;
}

export function safeImageUrl(url?: string | null): string | null {
  if (!url) return null;
  const u = url.trim();
  if (!u) return null;
  if (u.startsWith('/') || /^https?:\/\//i.test(u) || /^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,/i.test(u)) {
    return u;
  }
  return null;
}
