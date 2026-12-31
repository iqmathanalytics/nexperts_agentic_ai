/** Canonical Cloudflare Turnstile siteverify for enquiry submissions. */

export const TURNSTILE_ENQUIRY_ACTIONS = [
  "agentic_enquiry",
  "corporate_enquiry",
  "vibe_enquiry",
  "consultation",
] as const;

export type TurnstileEnquiryAction = (typeof TURNSTILE_ENQUIRY_ACTIONS)[number];

export type TurnstileEnv = {
  TURNSTILE_SECRET?: string;
  TURNSTILE_HOSTNAMES?: string;
};

type SiteverifyResult = {
  success?: boolean;
  action?: string;
  hostname?: string;
};

function parseHostnames(raw: string | undefined): Set<string> {
  return new Set(
    (raw ?? "")
      .split(",")
      .map((hostname) => hostname.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isTurnstileEnquiryAction(value: string): value is TurnstileEnquiryAction {
  return (TURNSTILE_ENQUIRY_ACTIONS as readonly string[]).includes(value);
}

export async function verifyTurnstileToken(opts: {
  env: TurnstileEnv;
  token: unknown;
  action: unknown;
  remoteip?: string;
}): Promise<{ ok: true } | { ok: false }> {
  const expectedHostnames = parseHostnames(opts.env.TURNSTILE_HOSTNAMES);
  const secret = opts.env.TURNSTILE_SECRET?.trim() ?? "";
  const token = typeof opts.token === "string" ? opts.token.trim() : "";
  const action = typeof opts.action === "string" ? opts.action.trim() : "";

  if (
    !secret ||
    token.length === 0 ||
    token.length > 2048 ||
    expectedHostnames.size === 0 ||
    !isTurnstileEnquiryAction(action)
  ) {
    return { ok: false };
  }

  let result: SiteverifyResult;
  try {
    const body = new URLSearchParams({
      secret,
      response: token,
    });
    if (opts.remoteip) body.set("remoteip", opts.remoteip);

    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      ...(typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
        ? { signal: AbortSignal.timeout(10_000) }
        : {}),
      body,
    });
    if (!response.ok) return { ok: false };
    result = (await response.json()) as SiteverifyResult;
  } catch {
    return { ok: false };
  }

  const hostname = String(result.hostname || "")
    .trim()
    .toLowerCase();

  if (!result.success || result.action !== action || !expectedHostnames.has(hostname)) {
    return { ok: false };
  }

  return { ok: true };
}

export function clientIpFromRequest(request: Request): string | undefined {
  const cfIp = request.headers.get("CF-Connecting-IP")?.trim();
  if (cfIp) return cfIp;
  const forwarded = request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim();
  return forwarded || undefined;
}
