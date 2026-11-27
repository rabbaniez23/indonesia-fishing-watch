import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";

export const metadata: Metadata = { title: "Masuk · Indonesia Fishing Watch" };

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#040605]" />}>
      <AuthLayout initialMode="login" />
    </Suspense>
  );
}
