import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { isGoogleAuthEnabled } from "@/lib/auth/google";

export const metadata: Metadata = { title: "Daftar Akun · Indonesia Fishing Watch" };

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#040605]" />}>
      <AuthForms mode="register" />
    </Suspense>
  );
}

/** Dibaca saat request (bukan saat build), supaya tombol Google muncul cukup dengan mengisi env lalu restart. */
async function AuthForms({ mode }: { mode: "login" | "register" }) {
  await connection();
  return <AuthLayout initialMode={mode} googleEnabled={isGoogleAuthEnabled()} />;
}
