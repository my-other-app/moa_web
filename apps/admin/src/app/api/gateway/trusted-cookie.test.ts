import { describe, expect, it, vi } from "vitest";

import { gatewayMount, rerootCookiePath } from "@moa/auth/gateway";

/**
 * Backend batch 2's "trust this computer" cookie: httpOnly, SameSite=Strict,
 * Path=/api/v1/auth. The portal signs in through /api/gateway, so the
 * gateway must pass Set-Cookie out with its path re-rooted at the mount, and
 * pass the browser's Cookie header back in on the next /auth/token.
 */
const TRUST = "moa_trusted_device=abc.def; HttpOnly; Max-Age=2592000; Path=/api/v1/auth; SameSite=strict; Secure";
const upstream = vi.fn(async (_url: string, _init?: RequestInit) => {
  const headers = new Headers({ "content-type": "application/json" });
  headers.append("set-cookie", TRUST);
  headers.append("set-cookie", "access_token=x; HttpOnly; Path=/; SameSite=lax");
  return new Response('{"access_token":"x","token_type":"bearer"}', { status: 200, headers });
});
vi.stubGlobal("fetch", upstream);
vi.stubEnv("MOA_API_URL", "http://api.test");

const route = await import("./[...path]/route");
const HOST = "main-portal.myotherapp.in";

describe("the trusted-computer cookie through the gateway", () => {
  it("re-roots an API-scoped path and leaves the session's alone", () => {
    expect(rerootCookiePath(TRUST, "/api/gateway")).toContain("Path=/api/gateway/api/v1/auth;");
    expect(rerootCookiePath(TRUST, "/api/gateway")).toContain("SameSite=strict");
    expect(rerootCookiePath("a=1; Path=/; HttpOnly", "/api/gateway")).toBe("a=1; Path=/; HttpOnly");
    expect(rerootCookiePath(TRUST, "")).toBe(TRUST);
    expect(gatewayMount("https://h/api/gateway/api/v1/auth/token", "/api/v1/auth/token")).toBe("/api/gateway");
  });

  it("sends the browser's cookie up on /auth/token and hands the new one back", async () => {
    const req = new Request(`https://${HOST}/api/gateway/api/v1/auth/token`, {
      method: "POST",
      headers: { host: HOST, origin: `https://${HOST}`, "sec-fetch-site": "same-origin", cookie: "moa_trusted_device=old", "content-type": "application/x-www-form-urlencoded" },
      body: "username=a&password=b&trust_device=true",
    });
    const res = await route.POST(req, { params: Promise.resolve({ path: ["api", "v1", "auth", "token"] }) });
    expect(res.status).toBe(200);
    const sent = new Headers(upstream.mock.calls[0]![1]!.headers);
    expect(sent.get("cookie")).toBe("moa_trusted_device=old");
    const set = res.headers.getSetCookie();
    expect(set).toHaveLength(2);
    expect(set.find((c) => c.startsWith("moa_trusted_device="))).toContain("Path=/api/gateway/api/v1/auth");
    expect(set.find((c) => c.startsWith("access_token="))).toContain("Path=/;");
  });
});
