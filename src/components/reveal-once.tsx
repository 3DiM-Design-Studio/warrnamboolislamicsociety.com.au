"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Cards rise in (pure CSS, tied to scrolling) the first time they come into view. Once a card is at least half in view it is
// marked done and stays put, so scrolling back up and down does not replay the movement. Content that streams in later is picked up too.
export function RevealOnce() {
  const path = usePathname();
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.intersectionRatio >= 0.5) {
            (e.target as HTMLElement).dataset.done = "";
            seen.unobserve(e.target);
          }
        }
      },
      { threshold: [0.5] },
    );
    const scan = () => document.querySelectorAll<HTMLElement>(".reveal-cards > *:not([data-done])").forEach((el) => seen.observe(el));
    scan();
    const watch = new MutationObserver(scan);
    watch.observe(document.body, { childList: true, subtree: true });
    return () => {
      seen.disconnect();
      watch.disconnect();
    };
  }, [path]);
  return null;
}
