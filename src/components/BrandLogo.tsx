import { cn } from '@/lib/utils';
const logos = import.meta.glob('/src/assets/logo.*', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

const lightLogos = import.meta.glob('/src/assets/logo-haoxing.*', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

const logoSrc = Object.values(logos)[0];
const lightLogoSrc = Object.values(lightLogos)[0];

export function BrandLogo({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  if (!onDark && lightLogoSrc && logoSrc) {
    return (
      <>
        <span className="contents dark:hidden">
          <img src={lightLogoSrc} alt="Haoxing Mandarin Center" className={cn('w-auto', className)} />
        </span>
        <span className="hidden dark:contents">
          <img src={logoSrc} alt="Haoxing Mandarin Center" className={cn('w-auto', className)} />
        </span>
      </>
    );
  }

  if (logoSrc || lightLogoSrc) {
    return (
      <img
        src={onDark ? logoSrc || lightLogoSrc : lightLogoSrc || logoSrc}
        alt="Haoxing Mandarin Center"
        className={cn('w-auto', onDark && 'brightness-0 invert', className)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        'font-heading flex aspect-square items-center justify-center rounded-md text-2xl',
        onDark ? 'bg-background text-primary' : 'bg-primary text-primary-foreground',
        className,
      )}
    >
      好
    </span>
  );
}
