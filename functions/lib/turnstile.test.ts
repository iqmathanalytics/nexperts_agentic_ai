import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyTurnstileToken } from "./turnstile";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("verifyTurnstileToken", () => {
  const env = {
    TURNSTILE_SECRET: "test-secret",
    TURNSTILE_HOSTNAMES: "nexpertsai.com,www.nexpertsai.com",
  };

  it("rejects missing tokens without calling siteverify", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      verifyTurnstileToken({ env, token: "", action: "agentic_enquiry" }),
    ).resolves.toEqual({ ok: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("accepts a matching success, action, and hostname", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          action: "agentic_enquiry",
          hostname: "nexpertsai.com",
        }),
      }),
    );

    await expect(
      verifyTurnstileToken({
        env,
        token: "fresh-token",
        action: "agentic_enquiry",
        remoteip: "203.0.113.10",
      }),
    ).resolves.toEqual({ ok: true });
  });

  it("rejects a replayed or mismatched token", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: false,
          "error-codes": ["timeout-or-duplicate"],
        }),
      }),
    );

    await expect(
      verifyTurnstileToken({ env, token: "used-token", action: "vibe_enquiry" }),
    ).resolves.toEqual({ ok: false });
  });
});
