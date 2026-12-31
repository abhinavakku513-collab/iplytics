import { useEffect, useState } from "react";

export const link = (...parts) => `#/${parts.map(encodeURIComponent).join("/")}`;

function read() {
  return window.location.hash.replace(/^#\/?/, "").split("/").map((part) => {
    try { return decodeURIComponent(part); } catch { return part; }
  });
}

export function useRoute() {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const change = () => { setRoute(read()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  return route;
}

export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
