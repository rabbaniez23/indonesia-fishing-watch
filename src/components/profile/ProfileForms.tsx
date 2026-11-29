"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, KeyRound, User } from "lucide-react";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Button";
import { updateProfileAction, changePasswordAction, type ProfileFormState } from "@/lib/auth/actions";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/password-policy";
import type { SafeUser } from "@/lib/auth/service";

const initialFormState: ProfileFormState = {};

export function ProfileNameForm({ user }: { user: SafeUser }) {
  const [state, formAction, pending] = useActionState(updateProfileAction, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-4 max-w-[560px]">
      {state.error ? <Banner tone="error" title={state.error} /> : null}
      {state.success ? <Banner tone="success" title={state.success} /> : null}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="profile-name" className="text-xs font-bold tracking-[0.14em] uppercase text-ink-muted">
          Nama Lengkap
        </label>
        <input
          id="profile-name"
          name="name"
          type="text"
          defaultValue={user.name}
          required
          maxLength={120}
          style={{ backgroundColor: "#080808" }}
          className="h-11 w-full rounded-sm border border-border-control !bg-[#080808] px-3.5 text-sm font-light text-ink placeholder:text-ink-muted transition-all focus:border-white focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="profile-email" className="text-xs font-bold tracking-[0.14em] uppercase text-ink-muted">
          Alamat Email
        </label>
        <input
          id="profile-email"
          type="email"
          defaultValue={user.email}
          disabled
          style={{ backgroundColor: "#050505" }}
          className="h-11 w-full rounded-sm border border-white/10 !bg-[#050505] px-3.5 text-sm font-light text-ink-muted cursor-not-allowed opacity-80"
        />
        <p className="text-[11px] text-ink-muted">
          Alamat email tertaut dengan akun autentikasi Anda dan tidak dapat diubah secara langsung.
        </p>
      </div>

      <div className="pt-2">
        <Button
          type="submit"
          disabled={pending}
          loading={pending}
          loadingLabel="Menyimpan…"
          icon={<User className="size-4" />}
        >
          Simpan Perubahan
        </Button>
      </div>
    </form>
  );
}

/** `hasPassword` false untuk akun Google yang belum punya kata sandi: kolom kata sandi lama disembunyikan. */
export function ChangePasswordForm({ hasPassword = true }: { hasPassword?: boolean }) {
  const [state, formAction, pending] = useActionState(changePasswordAction, initialFormState);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <form action={formAction} className="flex flex-col gap-4 max-w-[560px]">
      {state.error ? <Banner tone="error" title={state.error} /> : null}
      {state.success ? <Banner tone="success" title={state.success} /> : null}

      {hasPassword && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="current-password" className="text-xs font-bold tracking-[0.14em] uppercase text-ink-muted">
            Kata Sandi Saat Ini
          </label>
          <div className="relative">
            <input
              id="current-password"
              name="currentPassword"
              type={showCurrent ? "text" : "password"}
              required
              autoComplete="current-password"
              placeholder="Masukkan kata sandi saat ini"
              style={{ backgroundColor: "#080808" }}
              className="h-11 w-full rounded-sm border border-border-control !bg-[#080808] px-3.5 pr-10 text-sm font-light text-ink placeholder:text-ink-muted transition-all focus:border-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowCurrent((v) => !v)}
              aria-label={showCurrent ? "Sembunyikan password" : "Lihat password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink transition-colors"
            >
              {showCurrent ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="new-password" className="text-xs font-bold tracking-[0.14em] uppercase text-ink-muted">
          Kata Sandi Baru
        </label>
        <div className="relative">
          <input
            id="new-password"
            name="newPassword"
            type={showNew ? "text" : "password"}
            required
            minLength={MIN_PASSWORD_LENGTH}
            autoComplete="new-password"
            placeholder={`Minimal ${MIN_PASSWORD_LENGTH} karakter`}
            style={{ backgroundColor: "#080808" }}
            className="h-11 w-full rounded-sm border border-border-control !bg-[#080808] px-3.5 pr-10 text-sm font-light text-ink placeholder:text-ink-muted transition-all focus:border-white focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowNew((v) => !v)}
            aria-label={showNew ? "Sembunyikan password" : "Lihat password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink transition-colors"
          >
            {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        <p className="text-[11px] text-ink-muted">
          Kata sandi minimal {MIN_PASSWORD_LENGTH} karakter dan tidak boleh menggunakan pola umum.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="confirm-password" className="text-xs font-bold tracking-[0.14em] uppercase text-ink-muted">
          Konfirmasi Kata Sandi Baru
        </label>
        <div className="relative">
          <input
            id="confirm-password"
            name="confirmPassword"
            type={showConfirm ? "text" : "password"}
            required
            minLength={MIN_PASSWORD_LENGTH}
            autoComplete="new-password"
            placeholder="Ulangi kata sandi baru"
            style={{ backgroundColor: "#080808" }}
            className="h-11 w-full rounded-sm border border-border-control !bg-[#080808] px-3.5 pr-10 text-sm font-light text-ink placeholder:text-ink-muted transition-all focus:border-white focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowConfirm((v) => !v)}
            aria-label={showConfirm ? "Sembunyikan password" : "Lihat password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink transition-colors"
          >
            {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>

      <div className="pt-2">
        <Button
          type="submit"
          disabled={pending}
          loading={pending}
          loadingLabel="Memperbarui…"
          icon={<KeyRound className="size-4" />}
        >
          {hasPassword ? "Perbarui Kata Sandi" : "Buat Kata Sandi"}
        </Button>
      </div>
    </form>
  );
}
