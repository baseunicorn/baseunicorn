import { describe, expect, it } from "vitest";
import { confirmLink, requestOrigin, safeCallback, signInEmail } from "../lib/signin-link";

const ORIGIN = "https://baseunicorn.com";
const CALLBACK = `${ORIGIN}/api/auth/callback/resend?callbackUrl=https%3A%2F%2Fbaseunicorn.com%2Fapp&token=abc123&email=founder%40example.com`;

describe("scanner-proof sign-in links", () => {
  it("emails a link to the confirm page on the same origin, carrying the callback intact", () => {
    const link = confirmLink(CALLBACK);
    expect(link.startsWith(`${ORIGIN}/login/confirm?link=`)).toBe(true);
    expect(new URL(link).searchParams.get("link")).toBe(CALLBACK);
  });

  it("follows only our own email callback with a token and email (no open redirect)", () => {
    expect(safeCallback(CALLBACK, ORIGIN)).toBe(CALLBACK);
    expect(safeCallback(CALLBACK.replace(ORIGIN, "https://evil.example"), ORIGIN)).toBeNull();
    expect(safeCallback(CALLBACK, "https://www.baseunicorn.com")).toBeNull();
    expect(safeCallback(`${ORIGIN}/api/auth/callback/google?token=a&email=b`, ORIGIN)).toBeNull();
    expect(safeCallback(`${ORIGIN}/api/auth/callback/resend?email=b`, ORIGIN)).toBeNull();
    expect(safeCallback("https://user:pw@baseunicorn.com/api/auth/callback/resend?token=a&email=b", ORIGIN)).toBeNull();
    expect(safeCallback("javascript:alert(1)", ORIGIN)).toBeNull();
    expect(safeCallback(undefined, ORIGIN)).toBeNull();
  });

  it("escapes the link in the email HTML and keeps a plain-text version", () => {
    const mail = signInEmail(`${ORIGIN}/login/confirm?link=a"><script>`, "baseunicorn.com");
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&quot;&gt;&lt;script&gt;");
    expect(mail.text).toContain("/login/confirm?link=");
  });

  it("uses the host the visitor used, behind a proxy or locally", () => {
    const h = (o: Record<string, string>) => new Headers(o);
    expect(requestOrigin(h({ host: "internal:3000", "x-forwarded-host": "baseunicorn.com", "x-forwarded-proto": "https" }))).toBe(ORIGIN);
    expect(requestOrigin(h({ host: "baseunicorn.com" }))).toBe(ORIGIN);
    expect(requestOrigin(h({ host: "127.0.0.1:3000" }))).toBe("http://127.0.0.1:3000");
  });
});
