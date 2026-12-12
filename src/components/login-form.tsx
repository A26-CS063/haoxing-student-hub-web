import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  ShieldCheck,
  TriangleAlert,
  X,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";

import { BrandLogo } from "@/components/BrandLogo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { AUTH_MODE } from "@/services/auth/authService";
import { MOCK_USERS } from "@/services/auth/mockAuthService";
import { AuthError } from "@/types/auth.type";

const loginSchema = z.object({
  email: z.string().min(1, "Email wajib diisi").email("Format email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
});

type LoginValues = z.infer<typeof loginSchema>;

interface LoginFormProps extends React.ComponentProps<"div"> {
  redirectTo: string;
  homePath?: string;
}

export function LoginForm({
  className,
  redirectTo,
  homePath = "/",
  ...props
}: LoginFormProps) {
  const { login, notice, clearNotice } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [showHelpBox, setShowHelpBox] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const {
    name: passwordName,
    ref: passwordRef,
    onChange: onPasswordChange,
    onBlur: onPasswordBlur,
  } = register("password");

  async function onSubmit(values: LoginValues) {
    setFormError(null);
    clearNotice();
    try {
      await login(values.email, values.password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setFormError(
        err instanceof AuthError ? err.message : "Terjadi kesalahan. Coba lagi sebentar lagi.",
      );
    }
  }

  function handlePasswordKeyState(e: React.KeyboardEvent<HTMLInputElement>) {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  }

  const showDemo = import.meta.env.DEV && AUTH_MODE === "mock";
  const demoAdmin = MOCK_USERS.find((u) => u.role === "admin" && u.isActive);
  const demoOwner = MOCK_USERS.find((u) => u.role === "owner" && u.isActive);

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      {/* Bar atas: Tombol balik ke Beranda & Badge Portal */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="-ml-2 gap-1.5 text-muted-foreground hover:text-foreground"
          onClick={() => navigate(homePath)}
        >
          <ArrowLeft className="size-4" />
          Kembali ke Beranda
        </Button>

        <Badge variant="outline" className="gap-1.5 font-normal text-muted-foreground">
          <ShieldCheck className="size-3.5 text-primary" />
          Portal Pengelola
        </Badge>
      </div>

      <Card className="overflow-hidden rounded-3xl border bg-card p-0 text-card-foreground shadow-sm">
        <CardContent className="grid p-0 md:grid-cols-2">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="bg-card p-6 text-primary md:p-10">
            <FieldGroup>
              <div className="flex flex-col items-start gap-4">
                <BrandLogo className="h-12 md:hidden" />
                <div className="flex flex-col gap-2">
                  <h1 className="font-heading text-3xl font-semibold uppercase leading-tight tracking-tight text-primary">
                    Selamat datang kembali
                  </h1>
                  <p className="text-balance text-primary/80">
                    Masuk untuk mengelola data siswa, kelas, dan operasional Haoxing Mandarin Center.
                  </p>
                </div>
              </div>

              {notice === "session_expired" && !formError && (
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
                <FieldLabel htmlFor="email" className="text-primary">
                  Email
                </FieldLabel>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  autoFocus
                  placeholder="nama@lembaga.id"
                  className="h-11 rounded-xl border-primary/25 text-foreground focus-visible:border-primary focus-visible:ring-primary/30"
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  {...register("email")}
                />
                <FieldError id="email-error" errors={[errors.email]} />
              </Field>

              <Field data-invalid={!!errors.password}>
                <div className="flex items-center justify-between gap-2">
                  <FieldLabel htmlFor="password" className="text-primary">
                    Kata sandi
                  </FieldLabel>
                  <button
                    type="button"
                    onClick={() => setShowHelpBox((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary/75 underline-offset-4 hover:text-primary hover:underline"
                  >
                    <HelpCircle className="size-3.5" />
                    Butuh bantuan?
                  </button>
                </div>

                <div className="relative">
                  <Input
                    id="password"
                    name={passwordName}
                    ref={passwordRef}
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    className="h-11 rounded-xl border-primary/25 pr-11 text-foreground focus-visible:border-primary focus-visible:ring-primary/30"
                    aria-invalid={!!errors.password}
                    aria-describedby={errors.password ? "password-error" : undefined}
                    onChange={onPasswordChange}
                    onBlur={onPasswordBlur}
                    onKeyDown={handlePasswordKeyState}
                    onKeyUp={handlePasswordKeyState}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 size-11 rounded-xl text-primary/70 hover:text-primary"
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </Button>
                </div>

                {capsLockOn && (
                  <p className="text-xs font-medium text-amber-700">
                    Caps Lock sedang aktif.
                  </p>
                )}

                {showHelpBox && (
                  <div className="mt-1 flex items-start justify-between gap-2 rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs text-primary/90">
                    <div>
                      <p className="font-semibold text-primary">Kendala akses akun?</p>
                      <p className="mt-0.5 leading-relaxed">
                        Hubungi admin atau pengelola lembaga untuk aktivasi akun maupun reset kata sandi.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowHelpBox(false)}
                      aria-label="Tutup bantuan"
                      className="text-primary/70 hover:text-primary"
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
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-full bg-primary text-base text-primary-foreground hover:bg-primary/90"
                >
                  {isSubmitting && <Loader2 className="animate-spin" />}
                  {isSubmitting ? "Memeriksa akun..." : "Masuk"}
                </Button>
              </Field>
            </FieldGroup>
          </form>

          {/* Panel kanan */}
          <div className="relative hidden h-full w-full flex-col items-center justify-center gap-6 overflow-hidden bg-primary p-10 text-center text-primary-foreground md:flex">
            <div className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-white/5" />
            <div className="pointer-events-none absolute -bottom-24 -left-24 size-64 rounded-full bg-white/5" />

            <div className="relative z-10 flex flex-col items-center gap-4">
              <BrandLogo className="max-h-52 w-auto max-w-full object-contain" />
              <p className="max-w-xs text-sm leading-relaxed text-primary-foreground/85">
                Pusat pengelolaan data siswa, jadwal kelas, penilaian, dan keuangan lembaga.
              </p>
            </div>

            <div className="relative z-10 flex flex-wrap justify-center gap-2 text-[11px] text-primary-foreground/80">
              <span className="rounded-full bg-white/10 px-3 py-1">Data Siswa</span>
              <span className="rounded-full bg-white/10 px-3 py-1">Jadwal Kelas</span>
              <span className="rounded-full bg-white/10 px-3 py-1">Keuangan</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {showDemo && demoAdmin && demoOwner && (
        <div className="rounded-lg border border-dashed p-3 text-sm">
          <p className="mb-2 text-muted-foreground">Akun demo (hanya mode pengembangan)</p>
          <div className="flex gap-2">
            {[demoAdmin, demoOwner].map((u) => (
              <Button
                key={u.id}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setValue("email", u.email);
                  setValue("password", u.password);
                }}
              >
                Isi akun {u.role === "admin" ? "admin" : "pemilik"}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Footer di bagian bawah */}
      <footer className="text-center text-xs text-muted-foreground">
        &copy; 2026 Haoxing Mandarin Center. Hak cipta dilindungi.
      </footer>
    </div>
  );
}