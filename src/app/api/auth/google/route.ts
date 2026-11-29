import { connection, NextResponse, type NextRequest } from "next/server";
import { publicOrigin } from "@/lib/api/public-url";
import {
  buildGoogleAuthUrl,
  generateCodeChallenge,
  generateCodeVerifier,
  generateOAuthState,
  getGoogleOAuthRedirectUri,
  GOOGLE_OAUTH_NEXT_COOKIE,
  GOOGLE_OAUTH_STATE_COOKIE,
  GOOGLE_OAUTH_VERIFIER_COOKIE,
  isGoogleAuthEnabled,
} from "@/lib/auth/google";
import { safeNextPath } from "@/lib/auth/session";

export async function GET(request: NextRequest) {
  // Jalankan per request: tanpa ini Next.js menyimpan jawaban saat build (ketika env Google belum ada).
  await connection();
  if (!isGoogleAuthEnabled()) {
    const loginUrl = new URL("/login", publicOrigin(request));
    loginUrl.searchParams.set("error", "google_not_configured");
    return NextResponse.redirect(loginUrl);
  }

  const next = safeNextPath(request.nextUrl.searchParams.get("next"));
  const state = generateOAuthState();
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = generateCodeChallenge(codeVerifier);
  const redirectUri = getGoogleOAuthRedirectUri(request);

  const authUrl = buildGoogleAuthUrl({
    redirectUri,
    state,
    codeChallenge,
  });

  const response = NextResponse.redirect(authUrl);

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 10 * 60, // 10 menit
  };

  response.cookies.set(GOOGLE_OAUTH_STATE_COOKIE, state, cookieOptions);
  response.cookies.set(GOOGLE_OAUTH_VERIFIER_COOKIE, codeVerifier, cookieOptions);
  response.cookies.set(GOOGLE_OAUTH_NEXT_COOKIE, next, cookieOptions);

  return response;
}
