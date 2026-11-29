import type { Metadata } from "next";
import { Suspense } from "react";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { StateView } from "@/components/ui/StateView";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { getUserProfile, hasUsablePassword } from "@/lib/auth/service";
import { requireUser } from "@/lib/auth/session";
import { formatDateUTC } from "@/lib/format";
import { ProfileNameForm, ChangePasswordForm } from "@/components/profile/ProfileForms";

export const metadata: Metadata = {
  title: "Profil Saya · Indonesia Fishing Watch",
  description: "Kelola informasi profil personal dan keamanan akun Anda.",
};

export default function ProfilePage() {
  return (
    <PageContainer>
      <PageHeader
        title="Profil Saya"
        description="Informasi akun, peran akses maritim, dan pengaturan keamanan kata sandi Anda."
      />
      <Suspense fallback={<StateView state="loading" title="Memuat profil…" />}>
        <ProfileContent />
      </Suspense>
    </PageContainer>
  );
}

async function ProfileContent() {
  const user = await requireUser();
  const profile = getUserProfile(user.id);
  const hasPassword = hasUsablePassword(user.id);

  return (
    <div className="flex flex-col gap-6">
      {/* Kartu Ringkasan Informasi Akun */}
      <Card>
        <CardHeader
          title="Informasi Akun"
          description="Data akun yang terdaftar pada sistem pemantauan maritim Indonesia Fishing Watch."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          <div className="flex flex-col gap-1 border border-border/60 bg-neutral-bg/40 p-4 rounded-sm">
            <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-ink-muted">
              Peran Akses
            </span>
            <div className="pt-1">
              <Badge tone={user.role === "admin" ? "info" : "neutral"}>
                {ROLE_LABELS[user.role]}
              </Badge>
            </div>
          </div>

          <div className="flex flex-col gap-1 border border-border/60 bg-neutral-bg/40 p-4 rounded-sm">
            <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-ink-muted">
              Status Akun
            </span>
            <div className="pt-1">
              <Badge tone={profile?.status === "active" ? "success" : "neutral"}>
                {profile?.status === "active" ? "Aktif" : "Nonaktif"}
              </Badge>
            </div>
          </div>

          <div className="flex flex-col gap-1 border border-border/60 bg-neutral-bg/40 p-4 rounded-sm">
            <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-ink-muted">
              Terdaftar Sejak
            </span>
            <span className="text-sm font-semibold text-ink pt-1">
              {profile?.createdAt ? formatDateUTC(profile.createdAt) : "—"}
            </span>
          </div>

          <div className="flex flex-col gap-1 border border-border/60 bg-neutral-bg/40 p-4 rounded-sm">
            <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-ink-muted">
              ID Pengguna
            </span>
            <span className="text-xs font-mono text-ink-muted truncate pt-1" title={user.id}>
              {user.id}
            </span>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form Ubah Nama Profil */}
        <Card>
          <CardHeader
            title="Nama Tampilan"
            description="Ubah nama yang ditampilkan pada navigasi dan catatan sistem."
          />
          <ProfileNameForm user={user} />
        </Card>

        {/* Form Ubah Kata Sandi */}
        <Card>
          <CardHeader
            title="Keamanan Kata Sandi"
            description={
              hasPassword
                ? "Perbarui kata sandi secara berkala untuk menjaga keamanan akses workspace Anda."
                : "Akun ini masuk lewat Google. Buat kata sandi bila ingin bisa masuk juga dengan email dan kata sandi."
            }
          />
          <ChangePasswordForm hasPassword={hasPassword} />
        </Card>
      </div>
    </div>
  );
}
