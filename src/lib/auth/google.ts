import { createHash, randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";

export const GOOGLE_OAUTH_STATE_COOKIE = "ifw_oauth_state";
export const GOOGLE_OAUTH_VERIFIER_COOKIE = "ifw_oauth_verifier";
export const GOOGLE_OAUTH_NEXT_COOKIE = "ifw_oauth_next";

export type GoogleUserInfo = {
  sub: string;
  email: string;
  name?: string;
  picture?: string;
  email_verified: boolean;
};

export type GoogleTokenResponse = {
  access_token: string;
  id_token?: string;
  token_type: string;
  expires_in: number;
  scope?: string;
};

/** Cek apakah konfigurasi Google OAuth tersedia di env */
export function isGoogleAuthEnabled(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

/** Menghasilkan nilai state acak untuk proteksi CSRF */
export function generateOAuthState(): string {
  return randomBytes(24).toString("hex");
}

/** Menghasilkan code verifier acak untuk PKCE (RFC 7636) */
export function generateCodeVerifier(): string {
  return randomBytes(32).toString("base64url");
}

/** Menghasilkan S256 code challenge dari verifier */
export function generateCodeChallenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

/** Menentukan redirect URI yang konsisten (mengutamakan APP_BASE_URL bila ada) */
export function getGoogleOAuthRedirectUri(request: NextRequest): string {
  if (process.env.APP_BASE_URL) {
    try {
      return `${new URL(process.env.APP_BASE_URL).origin}/api/auth/google/callback`;
    } catch {
      // Abaikan APP_BASE_URL jika tidak valid
    }
  }
  const proto = request.headers.get("x-forwarded-proto") || request.nextUrl.protocol.replace(":", "") || "https";
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || request.nextUrl.host;
  return `${proto}://${host}/api/auth/google/callback`;
}

/** Membangun URL otorisasi Google OAuth 2.0 */
export function buildGoogleAuthUrl({
  redirectUri,
  state,
  codeChallenge,
}: {
  redirectUri: string;
  state: string;
  codeChallenge: string;
}): string {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new Error("GOOGLE_CLIENT_ID belum dikonfigurasi.");
  }

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");
  url.searchParams.set("access_type", "online");

  return url.toString();
}

/** Menukarkan authorization code dengan access token & id token */
export async function exchangeGoogleCode({
  code,
  codeVerifier,
  redirectUri,
}: {
  code: string;
  codeVerifier: string;
  redirectUri: string;
}): Promise<GoogleTokenResponse> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Kredensial Google OAuth belum dikonfigurasi.");
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    code,
    code_verifier: codeVerifier,
    grant_type: "authorization_code",
    redirect_uri: redirectUri,
  });

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Gagal menukarkan token Google: ${res.status} ${errorText}`);
  }

  return (await res.json()) as GoogleTokenResponse;
}

/** Mengambil profil pengguna dari Google userinfo endpoint */
export async function fetchGoogleUserInfo(accessToken: string): Promise<GoogleUserInfo> {
  const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Gagal mengambil profil Google: ${res.status} ${errorText}`);
  }

  return (await res.json()) as GoogleUserInfo;
}
