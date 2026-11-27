import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";

export const metadata: Metadata = { title: "Daftar Akun · Indonesia Fishing Watch" };

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#040605]" />}>
      <AuthLayout initialMode="register" />
    </Suspense>
  );
}
