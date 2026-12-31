import { LAZY_MOUNT_ALL_EVENT } from "@/components/perf/LazyWhenVisible";

const NAV_OFFSET_PX = 72;

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function waitForStableTarget(id: string, timeoutMs = 3500) {
  const started = Date.now();
  let lastTop = -1;
  let lastHeight = -1;
  let stable = 0;

  while (Date.now() - started < timeoutMs) {
    const el = document.getElementById(id);
    const top = el ? Math.round(el.getBoundingClientRect().top + window.scrollY) : -1;
    const height = document.documentElement.scrollHeight;
    if (el && top === lastTop && height === lastHeight) {
      stable += 1;
      if (stable >= 4) return el;
    } else {
      stable = 0;
    }
    lastTop = top;
    lastHeight = height;
    await wait(50);
  }

  return document.getElementById(id);
}

export async function scrollToHashId(id: string, behavior: ScrollBehavior = "smooth") {
  if (!id) return;
  window.dispatchEvent(new Event(LAZY_MOUNT_ALL_EVENT));
  const el = await waitForStableTarget(id);
  if (!el) return;

  const scrollTarget = () => {
    const section = document.getElementById(id);
    if (!section) return null;
    if (id === "enquire" && window.innerWidth < 1024) {
      return section.querySelector("form") ?? section;
    }
    return section;
  };

  const target = scrollTarget();
  if (!target) return;
  const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - NAV_OFFSET_PX);
  window.scrollTo({ top, behavior });

  await wait(behavior === "smooth" ? 450 : 50);
  const settled = scrollTarget();
  if (!settled) return;
  const delta = settled.getBoundingClientRect().top - NAV_OFFSET_PX;
  if (Math.abs(delta) > 12) {
    const corrected = Math.max(0, settled.getBoundingClientRect().top + window.scrollY - NAV_OFFSET_PX);
    window.scrollTo({ top: corrected, behavior: "auto" });
  }
}

export function hashIdFromHref(href: string | null): string | null {
  if (!href) return null;
  if (href.startsWith("#") && href.length > 1) return href.slice(1);
  try {
    const url = new URL(href, window.location.href);
    if (url.origin === window.location.origin && url.pathname === window.location.pathname && url.hash.length > 1) {
      return url.hash.slice(1);
    }
  } catch {
    return null;
  }
  return null;
}
