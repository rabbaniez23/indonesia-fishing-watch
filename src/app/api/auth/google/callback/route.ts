import { connection, NextResponse, type NextRequest } from "next/server";
import { publicOrigin } from "@/lib/api/public-url";
import { recordAudit } from "@/lib/audit";
import {
  exchangeGoogleCode,
  fetchGoogleUserInfo,
  getGoogleOAuthRedirectUri,
  GOOGLE_OAUTH_NEXT_COOKIE,
  GOOGLE_OAUTH_STATE_COOKIE,
  GOOGLE_OAUTH_VERIFIER_COOKIE,
  isGoogleAuthEnabled,
} from "@/lib/auth/google";
import { AuthError, createSession, findOrCreateOAuthUser } from "@/lib/auth/service";
import { safeNextPath, SESSION_COOKIE } from "@/lib/auth/session";

export async function GET(request: NextRequest) {
  // Jalankan per request: tanpa ini Next.js menyimpan jawaban saat build (ketika env Google belum ada).
  await connection();
  const searchParams = request.nextUrl.searchParams;
  const errorParam = searchParams.get("error");
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  const storedState = request.cookies.get(GOOGLE_OAUTH_STATE_COOKIE)?.value;
  const codeVerifier = request.cookies.get(GOOGLE_OAUTH_VERIFIER_COOKIE)?.value;
  const nextTarget = safeNextPath(request.cookies.get(GOOGLE_OAUTH_NEXT_COOKIE)?.value);

  function makeRedirect(path: string, error?: string) {
    const url = new URL(path, publicOrigin(request));
    if (error) url.searchParams.set("error", error);
    const res = NextResponse.redirect(url);
    res.cookies.delete(GOOGLE_OAUTH_STATE_COOKIE);
    res.cookies.delete(GOOGLE_OAUTH_VERIFIER_COOKIE);
    res.cookies.delete(GOOGLE_OAUTH_NEXT_COOKIE);
    return res;
  }

  if (errorParam) {
    return makeRedirect("/login", errorParam === "access_denied" ? "oauth_cancelled" : "oauth_failed");
  }

  if (!code || !state || !storedState || state !== storedState || !codeVerifier) {
    return makeRedirect("/login", "oauth_failed");
  }

  if (!isGoogleAuthEnabled()) {
    return makeRedirect("/login", "google_not_configured");
  }

  try {
    const redirectUri = getGoogleOAuthRedirectUri(request);
    const tokenResponse = await exchangeGoogleCode({
      code,
      codeVerifier,
      redirectUri,
    });

    const userInfo = await fetchGoogleUserInfo(tokenResponse.access_token);

    if (!userInfo.email || !userInfo.email_verified) {
      return makeRedirect("/login", "email_not_verified");
    }

    const user = findOrCreateOAuthUser({
      provider: "google",
      providerUserId: userInfo.sub,
      email: userInfo.email,
      name: userInfo.name || userInfo.email.split("@")[0],
    });

    const session = createSession(user.id);
    recordAudit({
      actorId: user.id,
      action: "session.login",
      entityType: "user",
      entityId: user.id,
      changes: { provider: "google" },
    });

    const response = NextResponse.redirect(new URL(nextTarget, publicOrigin(request)));
    response.cookies.delete(GOOGLE_OAUTH_STATE_COOKIE);
    response.cookies.delete(GOOGLE_OAUTH_VERIFIER_COOKIE);
    response.cookies.delete(GOOGLE_OAUTH_NEXT_COOKIE);

    response.cookies.set(SESSION_COOKIE, session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: session.expiresAt,
    });

    return response;
  } catch (err) {
    if (err instanceof AuthError && err.code === "ACCOUNT_DISABLED") {
      return makeRedirect("/login", "account_disabled");
    }
    console.error("Google OAuth callback error:", err);
    return makeRedirect("/login", "oauth_failed");
  }
}
