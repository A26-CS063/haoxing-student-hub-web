import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { NotFoundIllustration } from '@/components/NotFoundIllustration';

const BTN = 'h-11 rounded-lg px-6 font-medium';

export default function NotFoundPage() {
  const navigate = useNavigate();

  const handleBack = (): void => {
    if (window.history.length > 1) navigate(-1);
    else navigate('/');
  };

  return (
    <div className="bg-background text-foreground relative flex min-h-[70svh] w-full items-center justify-center overflow-hidden px-6 py-16">
      <span
        aria-hidden="true"
        className="font-heading text-foreground/[0.04] pointer-events-none absolute text-[12rem] leading-none font-medium tracking-tighter select-none md:text-[22rem]"
      >
        404
      </span>

      <div
        aria-hidden="true"
        className="bg-primary/15 pointer-events-none absolute top-1/3 left-1/2 size-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[110px]"
      />

      <div className="relative flex max-w-xl flex-col items-center gap-6 text-center">
        <NotFoundIllustration />

        <span className="text-muted-foreground inline-flex items-center gap-2 font-mono text-xs">
          <span className="bg-primary size-1.5 rounded-[2px]" aria-hidden="true" />
          error 404
        </span>

        <h1 className="font-heading text-foreground text-3xl font-medium tracking-tighter text-balance md:text-5xl">
          Halaman tidak ditemukan
        </h1>

        <p className="text-muted-foreground max-w-md text-sm leading-relaxed md:text-base">
          Alamat yang Anda buka tidak ada atau sudah dipindah.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button asChild className={BTN}>
            <Link to="/portal">Kembali ke beranda</Link>
          </Button>
          <Button type="button" variant="outline" className={BTN} onClick={handleBack}>
            <ArrowLeft className="size-4" />
            Halaman sebelumnya
          </Button>
        </div>
      </div>
    </div>
  );
}
