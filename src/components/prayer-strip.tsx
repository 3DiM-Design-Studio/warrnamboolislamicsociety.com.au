"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Moon } from "lucide-react";
import { PRAYERS, addDays, fmtTime, melbourneMinutes, melbourneToday } from "@/lib/prayer";
import type { TodayIqamah } from "@/lib/content";
import { timetableAzan } from "@/lib/timetable";

const inText = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${Math.max(m, 1)} min`);

// Maps the timetable's prayer names to the Iqamah list's names.
const IQAMAH_KEY = { fajr: "fajr", dhuhr: "zuhr", asr: "asr", maghrib: "maghrib", isha: "isha" } as const;

// Worked out in the browser, so it is always right.
function nextPrayer(iqamah: TodayIqamah | null) {
  const today = melbourneToday();
  const now = melbourneMinutes();
  const az = timetableAzan(today);
  if (az) {
    for (const [key, name] of PRAYERS) {
      if (az[key] > now) return { name, azan: az[key], mins: az[key] - now, tomorrow: false, iqamah: iqamah?.times[IQAMAH_KEY[key]] ?? null };
    }
  }
  const tomorrow = timetableAzan(addDays(today, 1));
  if (!tomorrow) return null;
  return { name: PRAYERS[0][1], azan: tomorrow.fajr, mins: tomorrow.fajr + 1440 - now, tomorrow: true, iqamah: null as string | null };
}

// The minute right now, so "in 2h 5m" keeps itself up to date. The server cannot know it, so it sends null.
const subscribe = (cb: () => void) => {
  const t = window.setInterval(cb, 20000);
  return () => window.clearInterval(t);
};
const minuteNow = () => Math.floor(Date.now() / 60000);

function Line({ text }: { text: string }) {
  return (
    <span className="flex shrink-0 items-center gap-2.5 pr-10 text-[13px] font-semibold whitespace-nowrap">
      <Moon className="size-3.5" aria-hidden />
      {text}
    </span>
  );
}

// Home page only (hidden elsewhere by globals.css): the next prayer slides slowly across, right under the Bismillah banner.
export function PrayerStrip({ iqamah }: { iqamah: TodayIqamah | null }) {
  const tick = useSyncExternalStore(subscribe, minuteNow, () => null);
  const next = tick === null ? null : nextPrayer(iqamah);
  const text = next
    ? `Next prayer: ${next.name} ${fmtTime(next.azan)} · in ${inText(next.mins)}${next.tomorrow ? " (tomorrow)" : ""}${next.iqamah ? ` · Iqamah ${next.iqamah}` : ""}`
    : "Next prayer";

  return (
    <Link href="/prayer-times" className="prayer-strip bg-brand-gradient text-brand-dark" aria-label={text}>
      <span className="prayer-strip-marquee" aria-hidden>
        <span className="prayer-strip-track">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} className={i < 2 ? "contents" : "hidden md:contents"}><Line text={text} /></span>
          ))}
        </span>
      </span>
      <span className="prayer-strip-static px-4 py-2 text-center text-[13px] font-semibold">{text}</span>
    </Link>
  );
}
