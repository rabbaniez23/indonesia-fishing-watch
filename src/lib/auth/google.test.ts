import { describe, expect, it } from "vitest";
import {
  buildGoogleAuthUrl,
  generateCodeChallenge,
  generateCodeVerifier,
  generateOAuthState,
  isGoogleAuthEnabled,
} from "./google";

describe("google oauth utils", () => {
  it("generateOAuthState menghasilkan token hex acak", () => {
    const s1 = generateOAuthState();
    const s2 = generateOAuthState();
    expect(s1).toHaveLength(48); // 24 bytes in hex
    expect(s1).not.toBe(s2);
  });

  it("generateCodeVerifier dan generateCodeChallenge mematuhi spesifikasi PKCE S256", () => {
    const verifier = generateCodeVerifier();
    expect(verifier.length).toBeGreaterThan(30);
    const challenge = generateCodeChallenge(verifier);
    expect(challenge).not.toBe(verifier);
    expect(challenge).not.toContain("=");
    // S256 SHA-256 base64url length is 43 characters
    expect(challenge).toHaveLength(43);
  });

  it("buildGoogleAuthUrl membentuk URL otorisasi Google dengan parameter lengkap", () => {
    process.env.GOOGLE_CLIENT_ID = "test-client-id.apps.googleusercontent.com";
    const urlString = buildGoogleAuthUrl({
      redirectUri: "http://localhost:3000/api/auth/google/callback",
      state: "random-state-123",
      codeChallenge: "code-challenge-abc",
    });

    const parsed = new URL(urlString);
    expect(parsed.origin).toBe("https://accounts.google.com");
    expect(parsed.pathname).toBe("/o/oauth2/v2/auth");
    expect(parsed.searchParams.get("client_id")).toBe("test-client-id.apps.googleusercontent.com");
    expect(parsed.searchParams.get("redirect_uri")).toBe("http://localhost:3000/api/auth/google/callback");
    expect(parsed.searchParams.get("response_type")).toBe("code");
    expect(parsed.searchParams.get("scope")).toBe("openid email profile");
    expect(parsed.searchParams.get("state")).toBe("random-state-123");
    expect(parsed.searchParams.get("code_challenge")).toBe("code-challenge-abc");
    expect(parsed.searchParams.get("code_challenge_method")).toBe("S256");
  });

  it("isGoogleAuthEnabled memeriksa keberadaan kredensial Google", () => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    expect(isGoogleAuthEnabled()).toBe(false);

    process.env.GOOGLE_CLIENT_ID = "client-id";
    expect(isGoogleAuthEnabled()).toBe(false);

    process.env.GOOGLE_CLIENT_SECRET = "client-secret";
    expect(isGoogleAuthEnabled()).toBe(true);
  });
});
