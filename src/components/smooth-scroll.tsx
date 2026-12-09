"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useSyncExternalStore } from "react";

// Loaded as its own piece after the page is ready, so it does not add to what every page must download first.
const ReactLenis = dynamic(() => import("lenis/react").then((m) => m.ReactLenis), { ssr: false });

const noSubscribe = () => () => {};
const wantsMotion = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Lenis smooth scrolling for the whole page (website and admin), skipped when the visitor prefers reduced motion.
export function SmoothScroll() {
  const wants = useSyncExternalStore(noSubscribe, wantsMotion, () => false);
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if (!wants) return;
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(() => setIdle(true), { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(() => setIdle(true), 1500);
    return () => clearTimeout(id);
  }, [wants]);
  return wants && idle ? <ReactLenis root options={{ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true }} /> : null;
}
