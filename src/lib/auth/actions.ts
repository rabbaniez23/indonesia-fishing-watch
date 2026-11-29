"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { recordAudit } from "@/lib/audit";
import {
  acceptInvite,
  authenticate,
  AuthError,
  changeUserPassword,
  createSession,
  createUser,
  LOCKOUT_WINDOW_MS,
  revokeSession,
  hasUsablePassword,
  updateProfileName,
  validateSession,
} from "./service";
import { clearSessionCookie, requireUser, safeNextPath, SESSION_COOKIE, setSessionCookie } from "./session";

/** `values` mengisi ulang kolom (selain kata sandi) setelah error, karena React mengosongkan form sesudah action. */
export type FormState = { error: string | null; values?: Record<string, string> };
export type ProfileFormState = { error?: string | null; success?: string | null };

function field(formData: FormData, name: string, max = 512): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, max) : "";
}

export async function registerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const firstName = field(formData, "firstName", 60).trim();
  const lastName = field(formData, "lastName", 60).trim();
  const name = [firstName, lastName].filter(Boolean).join(" ");
  const email = field(formData, "email", 254);
  const password = field(formData, "password", 256);
  const next = safeNextPath(formData.get("next"));
  const values = { firstName, lastName, email };
  if (!firstName) return { error: "Nama depan wajib diisi.", values };

  try {
    const user = await createUser({ name, email, password, role: "user" }, null, { emailVerified: false });
    const session = createSession(user.id);
    await setSessionCookie(session.token, session.expiresAt);
    recordAudit({ actorId: user.id, action: "session.login", entityType: "user", entityId: user.id });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: error.message, values };
    }
    return { error: "Terjadi kesalahan saat pendaftaran. Silakan periksa data Anda.", values };
  }
  redirect(next);
}

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = field(formData, "email", 254);
  const password = field(formData, "password", 256);
  const next = safeNextPath(formData.get("next"));

  const result = await authenticate(email, password);
  if (!result.ok) {
    return {
      error:
        result.reason === "locked"
          ? `Terlalu banyak percobaan gagal. Coba lagi dalam ${LOCKOUT_WINDOW_MS / 60_000} menit.`
          : "Email atau kata sandi salah. Akun yang dibuat lewat Google masuk dengan tombol Google.",
      values: { email },
    };
  }
  const session = createSession(result.user.id);
  await setSessionCookie(session.token, session.expiresAt);
  recordAudit({ actorId: result.user.id, action: "session.login", entityType: "user", entityId: result.user.id });
  redirect(next);
}

export async function logoutAction(): Promise<void> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) {
    const user = validateSession(token);
    revokeSession(token);
    if (user) recordAudit({ actorId: user.id, action: "session.logout", entityType: "user", entityId: user.id });
  }
  await clearSessionCookie();
  redirect("/login");
}

export async function acceptInviteAction(token: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const name = field(formData, "name", 120);
  const password = field(formData, "password", 256);
  const confirm = field(formData, "confirm", 256);
  if (password !== confirm) return { error: "Konfirmasi kata sandi tidak sama." };

  try {
    const user = await acceptInvite(token, { name, password });
    const session = createSession(user.id);
    await setSessionCookie(session.token, session.expiresAt);
  } catch (error) {
    if (error instanceof AuthError) return { error: error.message };
    throw error;
  }
  redirect("/overview");
}

export async function updateProfileAction(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const user = await requireUser();
  const name = field(formData, "name", 120).trim();
  if (!name) return { error: "Nama wajib diisi." };

  try {
    updateProfileName(user.id, name);
    revalidatePath("/profile");
    return { error: null, success: "Nama profil berhasil diperbarui." };
  } catch (error) {
    if (error instanceof AuthError) return { error: error.message };
    return { error: "Gagal memperbarui nama profil." };
  }
}

export async function changePasswordAction(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const user = await requireUser();
  const currentPassword = field(formData, "currentPassword", 256);
  const newPassword = field(formData, "newPassword", 256);
  const confirmPassword = field(formData, "confirmPassword", 256);

  const needsCurrent = hasUsablePassword(user.id);
  if ((needsCurrent && !currentPassword) || !newPassword || !confirmPassword) {
    return { error: "Semua kolom kata sandi wajib diisi." };
  }
  if (newPassword !== confirmPassword) {
    return { error: "Konfirmasi kata sandi baru tidak cocok." };
  }

  try {
    await changeUserPassword(user.id, currentPassword, newPassword);
    if (!needsCurrent) revalidatePath("/profile"); // akun Google kini punya kata sandi: form berganti ke mode "perbarui"
    return { error: null, success: "Kata sandi berhasil diperbarui." };
  } catch (error) {
    if (error instanceof AuthError) return { error: error.message };
    return { error: "Gagal mengubah kata sandi." };
  }
}
