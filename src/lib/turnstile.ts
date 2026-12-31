/** Public Turnstile sitekey — safe to ship in the browser bundle. */
export const TURNSTILE_SITE_KEY =
  (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined)?.trim() ||
  "0x4AAAAAAHLPF6-zw4QoW9y0";

export const TURNSTILE_ACTIONS = {
  agentic: "agentic_enquiry",
  corporate: "corporate_enquiry",
  vibe: "vibe_enquiry",
  consultation: "consultation",
} as const;

export type TurnstileAction = (typeof TURNSTILE_ACTIONS)[keyof typeof TURNSTILE_ACTIONS];
