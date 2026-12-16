import { useState, type ComponentProps, type KeyboardEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Eye, EyeOff, Loader2, ShieldCheck, TriangleAlert, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';

import { BrandLogo } from '@/components/BrandLogo';
import { ModeToggle } from '@/components/mode-toggle';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { AuthError } from '@/types/auth.type';

const loginSchema = z.object({
  email: z.string().min(1, 'Email wajib diisi').email('Format email tidak valid'),
  password: z.string().min(1, 'Kata sandi wajib diisi'),
});

type LoginValues = z.infer<typeof loginSchema>;

const INPUT_CLASS = 'h-11 rounded-sm bg-transparent focus-visible:border-primary focus-visible:ring-primary/30';

const LINK_CLASS = 'font-semibold text-foreground underline underline-offset-4 transition-colors hover:text-primary';

const LOGO_THEMED = 'dark:brightness-0 dark:invert';

interface LoginFormProps extends ComponentProps<'div'> {
  redirectTo: string;
  homePath?: string;
}

export function LoginForm({ className, redirectTo, homePath = '/', ...props }: LoginFormProps) {
  const { login, notice, clearNotice } = useAuth();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [showHelpBox, setShowHelpBox] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const {
    name: passwordName,
    ref: passwordRef,
    onChange: onPasswordChange,
    onBlur: onPasswordBlur,
  } = register('password');

  async function onSubmit(values: LoginValues) {
    setFormError(null);
    clearNotice();
    try {
      await login(values.email, values.password);
      toast.success('Login berhasil. Selamat datang kembali!');
      navigate(redirectTo, {
        replace: true,
      });
    } catch (err: unknown) {
      const msg = err instanceof AuthError ? err.message : 'Terjadi kesalahan. Coba lagi sebentar lagi.';
      setFormError(msg);
      toast.error(msg);
    }
  }

  function handlePasswordKeyState(e: KeyboardEvent<HTMLInputElement>) {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  }

  return (
    <div
      className={cn('bg-background text-foreground fixed inset-0 z-50 grid overflow-y-auto md:grid-cols-2', className)}
      {...props}
    >
      <aside className="relative hidden items-center justify-center overflow-hidden border-r md:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,color-mix(in_oklab,var(--color-foreground)_28%,transparent)_1px,transparent_1.6px)] [mask-image:linear-gradient(to_right,black,transparent_55%)] bg-[size:7px_7px]"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,var(--color-primary)_1.2px,transparent_1.8px)] [mask-image:radial-gradient(ellipse_70%_60%_at_100%_100%,black,transparent_70%)] bg-[size:7px_7px]"
        />

        <div
          aria-hidden="true"
          className="bg-primary/20 pointer-events-none absolute -right-40 -bottom-40 size-[28rem] rounded-full blur-[120px]"
        />

        <div className="relative flex max-w-md flex-col items-center gap-8 px-10 text-center">
          <BrandLogo className={cn('h-16 w-auto', LOGO_THEMED)} />
          <h2 className="font-heading text-foreground text-4xl leading-[1.1] font-medium tracking-tighter text-balance lg:text-5xl">
            Kelola Haoxing dalam satu portal.
          </h2>
          <p className="text-muted-foreground text-sm leading-relaxed text-balance">
            Data siswa, jadwal kelas, penilaian, dan keuangan lembaga di satu tempat.
          </p>
        </div>
      </aside>

      <section className="relative flex min-h-svh flex-col px-6 py-6 md:px-12">
        <div className="flex items-center justify-between gap-2">
          <Button type="button" variant="ghost" size="sm" className="-ml-3 gap-2" onClick={() => navigate(homePath)}>
            <ArrowLeft className="size-4" />
            Beranda
          </Button>

          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-muted-foreground gap-1.5 font-mono text-xs font-normal">
              <ShieldCheck className="text-primary size-3.5" />
              portal-pengelola
            </Badge>
            <ModeToggle />
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="w-full max-w-md">
            <FieldGroup>
              <BrandLogo className={cn('mx-auto h-12 md:hidden', LOGO_THEMED)} />

              <div className="flex flex-col gap-3 text-center">
                <h1 className="font-heading text-foreground text-3xl font-medium tracking-tighter text-balance md:text-4xl">
                  Masuk ke Haoxing
                </h1>
                <p className="text-muted-foreground text-sm leading-relaxed text-balance">
                  Masuk untuk mengelola data siswa, kelas, dan operasional Haoxing Mandarin Center.
                </p>
              </div>

              {notice === 'session_expired' && !formError && (
                <Alert>
                  <TriangleAlert />
                  <AlertTitle>Sesi berakhir</AlertTitle>
                  <AlertDescription>Silakan masuk lagi untuk melanjutkan.</AlertDescription>
                </Alert>
              )}

              {formError && (
                <Alert variant="destructive">
                  <TriangleAlert />
                  <AlertTitle>Tidak bisa masuk</AlertTitle>
                  <AlertDescription>{formError}</AlertDescription>
                </Alert>
              )}

              <Field data-invalid={!!errors.email}>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  autoFocus
                  placeholder="nama@lembaga.id"
                  className={INPUT_CLASS}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  {...register('email')}
                />
                <FieldError id="email-error" errors={[errors.email]} />
              </Field>

              <Field data-invalid={!!errors.password}>
                <div className="flex items-center justify-between gap-2">
                  <FieldLabel htmlFor="password">Kata sandi</FieldLabel>

                  <button
                    type="button"
                    onClick={() => setShowHelpBox((prev) => !prev)}
                    className={cn(LINK_CLASS, 'text-xs')}
                  >
                    Butuh bantuan?
                  </button>
                </div>

                <div className="relative">
                  <Input
                    id="password"
                    name={passwordName}
                    ref={passwordRef}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Masukkan kata sandi"
                    className={cn(INPUT_CLASS, 'pr-11')}
                    aria-invalid={!!errors.password}
                    aria-describedby={errors.password ? 'password-error' : undefined}
                    onChange={onPasswordChange}
                    onBlur={onPasswordBlur}
                    onKeyDown={handlePasswordKeyState}
                    onKeyUp={handlePasswordKeyState}
                  />

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-foreground absolute top-0 right-0 size-11 rounded-sm hover:bg-transparent"
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </Button>
                </div>

                {capsLockOn && (
                  <p className="text-xs font-medium text-amber-600 dark:text-amber-400">Caps Lock sedang aktif.</p>
                )}

                {showHelpBox && (
                  <div className="bg-muted/50 mt-1 flex items-start justify-between gap-2 rounded-sm border p-3 text-xs">
                    <div>
                      <p className="text-foreground font-medium">Kendala akses akun?</p>
                      <p className="text-muted-foreground mt-0.5 leading-relaxed">
                        Hubungi admin atau pengelola lembaga untuk aktivasi akun maupun reset kata sandi.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowHelpBox(false)}
                      aria-label="Tutup bantuan"
                      className="text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                )}

                <FieldError id="password-error" errors={[errors.password]} />
              </Field>

              <Field>
                <Button
                  type="submit"
                  variant={'ghost'}
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-sm bg-rose-900 text-base font-medium text-white"
                >
                  {isSubmitting && <Loader2 className="animate-spin" />}
                  {isSubmitting ? 'Memeriksa akun...' : 'Masuk'}
                </Button>
              </Field>

              <p className="text-muted-foreground text-center text-sm">
                Belum punya akun?{' '}
                <button type="button" onClick={() => setShowHelpBox(true)} className={LINK_CLASS}>
                  Hubungi admin
                </button>
              </p>
            </FieldGroup>
          </form>
        </div>

        <footer className="text-muted-foreground text-center text-xs">
          &copy; 2026 Haoxing Mandarin Center. Hak cipta dilindungi.
        </footer>
      </section>
    </div>
  );
}
