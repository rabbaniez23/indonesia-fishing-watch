import Link from "next/link";
import { LogIn, LogOut, User, UserPlus } from "lucide-react";
import { logoutAction } from "@/lib/auth/actions";
import { ROLE_LABELS } from "@/lib/auth/roles";
import type { SafeUser } from "@/lib/auth/service";

/** Identitas pengguna aktif + tombol keluar di topbar, atau tombol Masuk & Daftar jika tamu. */
export function AccountMenu({ user }: { user: SafeUser | null }) {
  if (!user) {
    return (
      <div className="flex shrink-0 items-center gap-2 border-l border-border pl-3 md:pl-4">
        <Link
          href="/login"
          title="Masuk ke akun"
          className="inline-flex h-9 items-center gap-1.5 border border-border bg-surface px-3 text-caption font-semibold tracking-wide text-ink transition-colors hover:border-ink hover:bg-surface-hover"
        >
          <LogIn className="size-3.5 text-ink-muted" aria-hidden />
          <span>Masuk</span>
        </Link>
        <Link
          href="/register"
          title="Daftar akun baru"
          className="inline-flex h-9 items-center gap-1.5 bg-primary px-3 text-caption font-semibold tracking-wide text-inverse transition-colors hover:bg-primary-hover"
        >
          <UserPlus className="size-3.5" aria-hidden />
          <span className="hidden sm:inline">Daftar</span>
        </Link>
      </div>
    );
  }
  return (
    <div className="flex shrink-0 items-center gap-3 border-l border-border pl-4">
      {/* Tautan ke Profil Saya */}
      <Link
        href="/profile"
        title="Buka profil saya"
        className="group flex items-center gap-3 transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <div className="hidden size-9 items-center justify-center bg-primary-soft md:flex group-hover:bg-white/[0.12] transition-colors" aria-hidden>
          <User className="size-4 text-ink-muted group-hover:text-ink transition-colors" />
        </div>
        <div className="hidden min-w-0 text-right md:block">
          <p className="max-w-[160px] truncate text-caption font-bold tracking-wide uppercase group-hover:text-primary transition-colors">
            {user.name}
          </p>
          <p className="text-caption text-ink-muted">{ROLE_LABELS[user.role]}</p>
        </div>
      </Link>
      <form action={logoutAction}>
        <button
          type="submit"
          aria-label={`Keluar (${user.name})`}
          title="Keluar"
          className="inline-flex size-9 items-center justify-center border border-border text-ink-muted transition-colors hover:border-ink hover:bg-primary hover:text-inverse"
        >
          <LogOut className="size-4" aria-hidden />
        </button>
      </form>
    </div>
  );
}
