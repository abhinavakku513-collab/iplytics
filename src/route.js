import { useEffect, useState } from "react";

// Normal addresses on the live site. VITE_HASH=1 builds a copy that also works as a single file.
const HASH = import.meta.env.VITE_HASH === "1";

// The same two functions are in pipeline/slug.py.
export const slug = (name) => String(name).normalize("NFKD").replace(/[^\x20-\x7e]/g, "").toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const shard = (s) => [...s].reduce((n, c) => n + c.charCodeAt(0), 0) % 48;

export const link = (...parts) => `${HASH ? "#" : ""}/${parts.map(slug).join("/")}`;
export const bySlug = (names, s) => names.find((n) => slug(n) === s);
export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const read = () => (HASH ? window.location.hash.slice(1) : window.location.pathname).replace(/^\/|\/$/g, "").split("/");

export function go(to) {
  if (HASH) window.location.hash = to;
  else { window.history.pushState(null, "", to); window.dispatchEvent(new Event("moved")); }
}

export function useRoute() {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const change = () => setRoute(read());
    const moved = () => { change(); window.scrollTo(0, 0); };
    const click = (e) => {
      const a = e.target.closest?.("a[href^='/']");
      if (!a || a.target || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      go(a.getAttribute("href"));
    };
    window.addEventListener(HASH ? "hashchange" : "moved", moved);
    window.addEventListener("popstate", change);
    if (!HASH) document.addEventListener("click", click);
    return () => {
      window.removeEventListener(HASH ? "hashchange" : "moved", moved);
      window.removeEventListener("popstate", change);
      document.removeEventListener("click", click);
    };
  }, []);
  return route;
}

export function useTitle(title) {
  useEffect(() => { document.title = title ? `${title} | IPLytics` : "IPLytics: every IPL match since 2008"; }, [title]);
}
