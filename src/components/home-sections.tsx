import { Suspense } from "react";
import { EventCard, PostCard } from "@/components/story-cards";
import { CardsSkeleton, FaqSkeleton, SectionHeadingSkeleton, Skeleton } from "@/components/skeletons";
import { PrayerStrip } from "@/components/prayer-strip";
import { SectionHeading } from "@/components/section-heading";
import { getFaqs, getJumuah, getPosts, getToday, getTodayIqamah, getUpcomingEvents } from "@/lib/content";

// Each part of the home page that reads from the database loads on its own, so the hero, the three service
// cards and the menu show straight away while these fill in (each one shows a grey placeholder meanwhile).

const grid = "reveal-cards mt-8 grid gap-4 sm:grid-cols-3";

async function News() {
  const posts = await getPosts();
  return (
    <>
      <div className={grid}>
        {posts.slice(0, 3).map((p) => (
          <PostCard key={p.id} post={p} />
        ))}
      </div>
    </>
  );
}

export function HomeNews() {
  return (
    <section className="pt-16">
      <SectionHeading title="Latest from the community" href="/news" label="All news" />
      <Suspense fallback={<CardsSkeleton kind="post" count={3} label="Loading latest news" className={grid} />}>
        <News />
      </Suspense>
    </section>
  );
}

async function Events() {
  const [events, today] = await Promise.all([getUpcomingEvents(), getToday()]);
  if (events.length === 0) return null;
  return (
    <section className="pt-16">
      <SectionHeading title="Upcoming events" href="/events" label="All events" />
      <div className={grid}>
        {events.slice(0, 3).map((e) => (
          <EventCard key={e.id} event={e} today={today} />
        ))}
      </div>
    </section>
  );
}

// The whole section is hidden when nothing is planned, so its placeholder includes the heading.
export function HomeEvents() {
  return (
    <Suspense
      fallback={
        <section className="pt-16">
          <SectionHeadingSkeleton />
          <CardsSkeleton kind="event" count={3} label="Loading upcoming events" className={grid} />
        </section>
      }
    >
      <Events />
    </Suspense>
  );
}

async function Time() {
  const jumuah = await getJumuah();
  return <>{jumuah.today ?? "Fridays"}</>;
}

/** The big Jumu'ah time. The text size is set by the parent, so the placeholder is measured in "em". */
export function HomeJumuahTime() {
  return (
    <Suspense fallback={<Skeleton inline className="inline-block h-[0.72em] w-[3.4em] rounded-xl align-middle" />}>
      <Time />
    </Suspense>
  );
}

async function Faqs() {
  const faqs = await getFaqs("home");
  if (faqs.length === 0) return null;
  return (
    <section className="pt-16">
      <h2 className="text-[28px]/[1.25] font-bold sm:text-3xl">Frequently asked questions</h2>
      <div className="mt-6 divide-y divide-border rounded-2xl bg-card">
        {faqs.map((f) => (
          <details key={f.q} className="group px-5 py-2">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-medium">
              {f.q}
              <span className="text-xl transition group-open:rotate-45">+</span>
            </summary>
            <p className="mb-3 mt-1 text-sm text-muted">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function HomeFaqs() {
  return (
    <Suspense
      fallback={
        <section className="pt-16">
          <FaqSkeleton />
        </section>
      }
    >
      <Faqs />
    </Suspense>
  );
}

/** The moving "next prayer" strip, shown under the top banner on the Home page only. */
export async function PrayerStripData() {
  return <PrayerStrip iqamah={await getTodayIqamah()} />;
}
