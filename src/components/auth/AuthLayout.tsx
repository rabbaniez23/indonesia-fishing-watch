"use client";

import { useActionState, useEffect, useId, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/cn";
import { Banner } from "@/components/ui/Banner";
import { loginAction, registerAction, type FormState } from "@/lib/auth/actions";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/password-policy";
import { landingFont } from "@/components/landing/fonts";

type AuthMode = "login" | "register";

const initialFormState: FormState = { error: null };

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  google_not_configured:
    "Google OAuth belum dikonfigurasi di server. Pastikan GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET terpasang di .env.local.",
  oauth_failed: "Gagal masuk menggunakan akun Google. Silakan coba lagi.",
  oauth_cancelled: "Proses masuk dengan akun Google dibatalkan.",
  account_disabled: "Akun ini dinonaktifkan. Silakan hubungi administrator.",
  email_not_verified: "Email akun Google belum diverifikasi oleh Google.",
};

/** `googleEnabled` dibaca server dari env saat request, jadi tombol Google hanya tampil bila kuncinya terpasang. */
export function AuthLayout({ initialMode = "login", googleEnabled = false }: { initialMode?: AuthMode; googleEnabled?: boolean }) {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/overview";
  const oauthErrorKey = searchParams.get("error");
  const oauthErrorMessage = oauthErrorKey ? (OAUTH_ERROR_MESSAGES[oauthErrorKey] ?? "Terjadi kesalahan saat autentikasi Google.") : null;
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [showPassword, setShowPassword] = useState(false);

  // Tombol Back/Forward browser berpindah antara /login dan /register tanpa memuat ulang halaman.
  useEffect(() => {
    const onPop = () => setMode(window.location.pathname.startsWith("/register") ? "register" : "login");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function switchMode(newMode: AuthMode) {
    setMode(newMode);
    setShowPassword(false);
    const targetUrl = newMode === "register" ? "/register" : "/login";
    const params = new URLSearchParams(window.location.search);
    const url = params.toString() ? `${targetUrl}?${params.toString()}` : targetUrl;
    window.history.pushState(null, "", url);
  }

  return (
    <main
      className={`${landingFont.variable} relative min-h-dvh w-full overflow-hidden bg-black text-white font-[family-name:var(--font-landing)] selection:bg-white selection:text-black`}
    >
      {/* Full-Window Layout Container */}
      <div className="relative z-10 min-h-dvh w-full">
        {/* Desktop View: Full-Window Split & Sliding Layout */}
        <div className="relative hidden md:flex min-h-dvh w-full">
          {/* Slot A: Register Form (Located on the Left half) */}
          <div
            className={cn(
              "w-1/2 min-h-dvh flex items-center justify-center p-8 lg:p-14 transition-opacity duration-500",
              mode === "register" ? "opacity-100 z-10" : "opacity-0 pointer-events-none z-0"
            )}
            inert={mode !== "register"}
          >
            <div className="w-full max-w-[420px]">
              <RegisterFormContent
                next={next}
                googleEnabled={googleEnabled}
                oauthError={oauthErrorMessage}
                showPassword={showPassword}
                onTogglePassword={() => setShowPassword((v) => !v)}
                onSwitchToLogin={() => switchMode("login")}
              />
            </div>
          </div>

          {/* Slot B: Login Form (Located on the Right half) */}
          <div
            className={cn(
              "w-1/2 min-h-dvh flex items-center justify-center p-8 lg:p-14 transition-opacity duration-500 ml-auto",
              mode === "login" ? "opacity-100 z-10" : "opacity-0 pointer-events-none z-0"
            )}
            inert={mode !== "login"}
          >
            <div className="w-full max-w-[420px]">
              <LoginFormContent
                next={next}
                googleEnabled={googleEnabled}
                oauthError={oauthErrorMessage}
                showPassword={showPassword}
                onTogglePassword={() => setShowPassword((v) => !v)}
                onSwitchToRegister={() => switchMode("register")}
              />
            </div>
          </div>

          {/* Sliding Visual Showcase Panel (Translates smoothly from Left to Right) */}
          <div
            className={cn(
              "absolute top-0 bottom-0 w-1/2 z-20 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] p-3 lg:p-4 pointer-events-auto",
              mode === "login" ? "translate-x-0" : "translate-x-full"
            )}
          >
            <VisualShowcasePanel mode={mode} />
          </div>
        </div>

        {/* Mobile View: Stacked Responsive Layout */}
        <div className="flex md:hidden flex-col min-h-dvh w-full justify-between">
          {/* Top visual hero banner for mobile */}
          <div className="p-3">
            <VisualShowcasePanel mode={mode} compact />
          </div>

          <div className="flex-1 flex items-center justify-center px-5 py-8">
            <div className="w-full max-w-[400px]">
              {mode === "login" ? (
                <LoginFormContent
                  next={next}
                  googleEnabled={googleEnabled}
                  oauthError={oauthErrorMessage}
                  showPassword={showPassword}
                  onTogglePassword={() => setShowPassword((v) => !v)}
                  onSwitchToRegister={() => switchMode("register")}
                />
              ) : (
                <RegisterFormContent
                  next={next}
                  googleEnabled={googleEnabled}
                  oauthError={oauthErrorMessage}
                  showPassword={showPassword}
                  onTogglePassword={() => setShowPassword((v) => !v)}
                  onSwitchToLogin={() => switchMode("login")}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Visual Showcase Panel (Featuring /login-register.jpg)
// ---------------------------------------------------------------------------

function VisualShowcasePanel({
  mode,
  compact = false,
}: {
  mode: AuthMode;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-md border border-white/10 bg-black flex flex-col justify-end shadow-2xl",
        compact ? "h-56 sm:h-64 p-5 sm:p-6" : "h-full p-6 sm:p-8 lg:p-12"
      )}
    >
      {/* Background Image from public/login-register.jpg */}
      <Image
        src="/login-register.jpg"
        alt="Indonesia Fishing Watch Maritime Surveillance"
        fill
        priority
        sizes="(max-width: 768px) 100vw, 50vw"
        className="object-cover object-center"
      />

      {/* Atmospheric vignette & bottom contrast scrim for text readability */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/15"
      />

      {/* Hero Heading */}
      <div className="relative z-10 max-w-[480px]">
        <p className="mt-3.5 max-w-[62ch] text-sm sm:text-base text-white/80 leading-relaxed font-light">
          {mode === "register"
            ? "Daftarkan akun untuk memantau aktivitas perikanan, deteksi anomali AIS, dan data satelit ZEE Indonesia."
            : "Masuk ke platform pemantauan maritim terpadu berbasis satelit AIS, radar VIIRS & Copernicus Sentinel."}
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Social Auth Button (Google)
// ---------------------------------------------------------------------------

function SocialAuthButtons({ next }: { next: string }) {
  const href = `/api/auth/google${next ? `?next=${encodeURIComponent(next)}` : ""}`;
  return (
    <div>
      <a
        href={href}
        style={{ backgroundColor: "#080808" }}
        className="flex h-11 w-full items-center justify-center gap-2.5 rounded-sm border border-white/15 !bg-[#080808] px-4 text-xs font-bold tracking-[0.12em] uppercase text-white/90 transition-all hover:!bg-white hover:text-black active:scale-[0.98]"
      >
        <GoogleIcon className="size-4 shrink-0" />
        <span>Lanjutkan dengan Google</span>
      </a>
    </div>
  );
}

function FormDivider() {
  return (
    <div className="relative my-4 flex items-center justify-center">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-white/10" />
      </div>
      <span className="relative bg-black px-3 text-[11px] font-bold tracking-[0.14em] text-white/40 uppercase">
        Atau
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Login Form
// ---------------------------------------------------------------------------

function LoginFormContent({
  next,
  googleEnabled,
  oauthError,
  showPassword,
  onTogglePassword,
  onSwitchToRegister,
}: {
  next: string;
  googleEnabled: boolean;
  oauthError?: string | null;
  showPassword: boolean;
  onTogglePassword: () => void;
  onSwitchToRegister: () => void;
}) {
  const [state, formAction, pending] = useActionState(loginAction, initialFormState);
  const id = useId();

  return (
    <div className="flex flex-col justify-center">
      {/* Title */}
      <div className="text-center md:text-left mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white uppercase">
          Masuk ke Akun
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm font-light text-white/60">
          Masukkan kredensial Anda untuk mengakses akun.
        </p>
      </div>

      {googleEnabled && (
        <>
          <SocialAuthButtons next={next} />
          <FormDivider />
        </>
      )}

      {/* Login Form */}
      <form action={formAction} className="flex flex-col gap-3.5" noValidate>
        {state.error ? (
          <Banner tone="error" title={state.error} />
        ) : oauthError ? (
          <Banner tone="error" title={oauthError} />
        ) : null}
        <input type="hidden" name="next" value={next} />

        <div className="flex flex-col gap-1.5 text-left">
          <label
            htmlFor={`${id}-email`}
            className="text-xs font-bold tracking-[0.14em] uppercase text-white/80"
          >
            Email
          </label>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="username"
            defaultValue={state.values?.email}
            placeholder="contoh: johnfrans@gmail.com"
            required
            maxLength={254}
            style={{ backgroundColor: "#080808" }}
            className="h-11 w-full rounded-sm border border-white/15 !bg-[#080808] px-3.5 text-sm font-light text-white placeholder:text-white/30 transition-all focus:border-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5 text-left">
          <div className="flex items-center justify-between">
            <label
              htmlFor={`${id}-password`}
              className="text-xs font-bold tracking-[0.14em] uppercase text-white/80"
            >
              Kata Sandi
            </label>
            <span className="text-[11px] font-light text-white/50">Lupa? Hubungi Admin untuk reset.</span>
          </div>
          <div className="relative">
            <input
              id={`${id}-password`}
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi Anda"
              required
              maxLength={256}
              style={{ backgroundColor: "#080808" }}
              className="h-11 w-full rounded-sm border border-white/15 !bg-[#080808] px-3.5 pr-10 text-sm font-light text-white placeholder:text-white/30 transition-all focus:border-white focus:outline-none"
            />
            <button
              type="button"
              onClick={onTogglePassword}
              aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/90 transition-colors"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={pending}
          className="mt-2 flex h-11 w-full items-center justify-center rounded-sm bg-white text-xs font-bold tracking-[0.14em] uppercase text-black shadow-md transition-all hover:bg-neutral-200 active:scale-[0.99] disabled:opacity-60"
        >
          {pending ? "Sedang masuk…" : "Masuk"}
        </button>
      </form>

      {/* Switch to Register */}
      <p className="mt-5 text-center text-xs font-light text-white/60">
        Belum memiliki akun?{" "}
        <button
          type="button"
          onClick={onSwitchToRegister}
          className="font-bold text-white underline underline-offset-4 hover:text-white/80 uppercase tracking-wider transition-colors"
        >
          Daftar Sekarang
        </button>
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Register Form (Matches exact fields: First Name, Last Name, Email, Password)
// ---------------------------------------------------------------------------

function RegisterFormContent({
  next,
  googleEnabled,
  oauthError,
  showPassword,
  onTogglePassword,
  onSwitchToLogin,
}: {
  next: string;
  googleEnabled: boolean;
  oauthError?: string | null;
  showPassword: boolean;
  onTogglePassword: () => void;
  onSwitchToLogin: () => void;
}) {
  const [state, formAction, pending] = useActionState(registerAction, initialFormState);
  const id = useId();

  return (
    <div className="flex flex-col justify-center">
      {/* Title */}
      <div className="text-center md:text-left mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white uppercase">
          Daftar Akun Baru
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm font-light text-white/60">
          Masukkan data pribadi Anda untuk membuat akun.
        </p>
      </div>

      {googleEnabled && (
        <>
          <SocialAuthButtons next={next} />
          <FormDivider />
        </>
      )}

      {/* Register Form */}
      <form action={formAction} className="flex flex-col gap-3.5" noValidate>
        {state.error ? (
          <Banner tone="error" title={state.error} />
        ) : oauthError ? (
          <Banner tone="error" title={oauthError} />
        ) : null}
        <input type="hidden" name="next" value={next} />

        {/* 2-Column Name Inputs */}
        <div className="grid grid-cols-2 gap-3 text-left">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={`${id}-first-name`}
              className="text-xs font-bold tracking-[0.14em] uppercase text-white/80"
            >
              Nama Depan
            </label>
            <input
              id={`${id}-first-name`}
              name="firstName"
              type="text"
              autoComplete="given-name"
              defaultValue={state.values?.firstName}
              placeholder="contoh: Budi"
              required
              maxLength={60}
              style={{ backgroundColor: "#080808" }}
              className="h-11 w-full rounded-sm border border-white/15 !bg-[#080808] px-3.5 text-sm font-light text-white placeholder:text-white/30 transition-all focus:border-white focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={`${id}-last-name`}
              className="text-xs font-bold tracking-[0.14em] uppercase text-white/80"
            >
              Nama Belakang <span className="font-light tracking-normal normal-case text-white/45">(opsional)</span>
            </label>
            <input
              id={`${id}-last-name`}
              name="lastName"
              type="text"
              autoComplete="family-name"
              defaultValue={state.values?.lastName}
              placeholder="opsional"
              maxLength={60}
              style={{ backgroundColor: "#080808" }}
              className="h-11 w-full rounded-sm border border-white/15 !bg-[#080808] px-3.5 text-sm font-light text-white placeholder:text-white/30 transition-all focus:border-white focus:outline-none"
            />
          </div>
        </div>

        {/* Email */}
        <div className="flex flex-col gap-1.5 text-left">
          <label
            htmlFor={`${id}-email`}
            className="text-xs font-bold tracking-[0.14em] uppercase text-white/80"
          >
            Email
          </label>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            defaultValue={state.values?.email}
            placeholder="contoh: budi@gmail.com"
            required
            maxLength={254}
            style={{ backgroundColor: "#080808" }}
            className="h-11 w-full rounded-sm border border-white/15 !bg-[#080808] px-3.5 text-sm font-light text-white placeholder:text-white/30 transition-all focus:border-white focus:outline-none"
          />
        </div>

        {/* Password */}
        <div className="flex flex-col gap-1.5 text-left">
          <label
            htmlFor={`${id}-password`}
            className="text-xs font-bold tracking-[0.14em] uppercase text-white/80"
          >
            Kata Sandi
          </label>
          <div className="relative">
            <input
              id={`${id}-password`}
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Masukkan kata sandi Anda"
              required
              minLength={MIN_PASSWORD_LENGTH}
              maxLength={256}
              style={{ backgroundColor: "#080808" }}
              className="h-11 w-full rounded-sm border border-white/15 !bg-[#080808] px-3.5 pr-10 text-sm font-light text-white placeholder:text-white/30 transition-all focus:border-white focus:outline-none"
            />
            <button
              type="button"
              onClick={onTogglePassword}
              aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/90 transition-colors"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          <span className="text-[11px] font-light text-white/50">
            Minimal {MIN_PASSWORD_LENGTH} karakter.
          </span>
        </div>

        <button
          type="submit"
          disabled={pending}
          className="mt-2 flex h-11 w-full items-center justify-center rounded-sm bg-white text-xs font-bold tracking-[0.14em] uppercase text-black shadow-md transition-all hover:bg-neutral-200 active:scale-[0.99] disabled:opacity-60"
        >
          {pending ? "Membuat akun…" : "Daftar Sekarang"}
        </button>
        <p className="text-center text-[11px] font-light text-white/50">
          Dengan mendaftar, Anda menyetujui{" "}
          <a href="/privasi" className="underline underline-offset-2 hover:text-white">
            Kebijakan Privasi
          </a>
          .
        </p>
      </form>

      {/* Switch to Login */}
      <p className="mt-5 text-center text-xs font-light text-white/60">
        Sudah memiliki akun?{" "}
        <button
          type="button"
          onClick={onSwitchToLogin}
          className="font-bold text-white underline underline-offset-4 hover:text-white/80 uppercase tracking-wider transition-colors"
        >
          Masuk
        </button>
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SVG Icons for Google & GitHub
// ---------------------------------------------------------------------------

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        fill="#EA4335"
      />
    </svg>
  );
}
