import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/button';

export default function ForbiddenPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <ShieldAlert className="text-muted-foreground size-10" aria-hidden="true" />
      <h1 className="text-xl font-semibold">Anda tidak punya akses ke halaman ini</h1>
      <p className="text-muted-foreground text-sm">
        Halaman ini hanya tersedia untuk peran lain. Jika Anda merasa ini keliru, hubungi pemilik lembaga.
      </p>
      <Button asChild>
        <Link to="/">Kembali ke beranda</Link>
      </Button>
    </div>
  );
}
