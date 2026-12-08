import { hijriDate } from "@/lib/hijri";
import type { TodayIqamah } from "@/lib/content";
import { PRAYERS, type PrayerKey } from "@/lib/prayer-data";

/** Today's date, the Hijri date and the six prayer times, each with its Iqamah time. */
export function PrayerToday({ now, row, iqamah }: { now: Date; row: Record<PrayerKey, string>; iqamah?: TodayIqamah | null }) {
  return (
    <section className="rounded-2xl bg-card p-6">
      <p className="text-sm text-muted">
        Today,{" "}
        {now.toLocaleDateString("en-AU", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
        {hijriDate(now) && (
          <>
            {" "}
            &middot; <span className="font-medium text-brand-dark">{hijriDate(now)}</span>
          </>
        )}
      </p>
      {iqamah?.taraweeh && (
        <p className="mt-1 text-sm font-medium">
          Taraweeh tonight at {iqamah.taraweeh}
        </p>
      )}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {PRAYERS.map(({ key, label }) => (
          <div key={key} className="rounded-xl bg-background p-4">
            <p className="text-[13px] uppercase tracking-widest text-muted">
              {label}
            </p>
            <p className="mt-1 text-xl font-bold">{row[key]}</p>
            {iqamah && key !== "sunrise" && (
              <p className="mt-1 text-[13px] text-muted">
                Iqamah {iqamah.times[key]}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
