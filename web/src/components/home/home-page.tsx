import { Search } from "lucide-react";
import Link from "next/link";

import { ActivityRow } from "@/components/activities/activity-row";
import { WeeklyPicks } from "@/components/home/weekly-picks";
import { ExhibitionGrid } from "@/components/whats-on/exhibition-grid";
import { formatCount, formatShortRange } from "@/lib/activities/format";
import type { DayRow } from "@/lib/activities/home-sections";
import type { WeekRange } from "@/lib/dates/week-range";
import { FOOD_GUIDES } from "@/lib/food/guides";
import type { Activity } from "@/types/activity";
import type { WeeklyGuide } from "@/types/weekly-guide";

const SHORTCUTS = [
  { href: "/whats-on?tier=all&when=today", label: "Today" },
  { href: "/whats-on?tier=all&when=weekend", label: "This weekend" },
  { href: "/whats-on?tier=all&cost=free", label: "Free" },
  { href: "/whats-on?tier=all&category=family", label: "Family" },
  { href: "/whats-on?tier=regular", label: "Every week" },
  { href: "/whats-on?tier=exhibitions", label: "Exhibitions" },
  { href: "/eat", label: "Eat" },
];

interface HomePageProps {
  /** The published picks for the current week, when the editors have any. */
  guide: WeeklyGuide | null;
  currentWeek: WeekRange;
  /** One-off events from today to the end of next week. */
  comingUp: DayRow[];
  comingUpHref: string;
  everyWeek: DayRow[];
  exhibitions: Activity[];
}

/** A feed of real listings. A section with nothing in it is left out. */
export function HomePage({
  guide,
  currentWeek,
  comingUp,
  comingUpHref,
  everyWeek,
  exhibitions,
}: HomePageProps) {
  const hasListings =
    guide || comingUp.length || everyWeek.length || exhibitions.length;

  return (
    <main>
      <section className="border-b bg-card">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-3.5 px-[18px] pt-[22px] pb-5 md:items-center md:gap-[22px] md:px-8 md:pt-[52px] md:pb-10">
          <div className="flex max-w-[640px] flex-col gap-2.5 md:text-center">
            <h1 className="text-[28px] leading-[1.1] tracking-[-0.03em] md:text-[42px] md:leading-[1.06] md:tracking-[-0.035em]">
              What’s on in Hamilton{" "}
              <br className="hidden md:inline" />
              <span className="font-serif font-normal italic tracking-normal">
                this week
              </span>
            </h1>
            <p className="hidden text-base leading-[1.55] text-body md:block">
              Local markets, workshops, music and family activities, collected
              from council, library and community sources — and checked every
              week.
            </p>
          </div>

          <form
            action="/whats-on"
            role="search"
            className="flex w-full max-w-[640px] items-center gap-2 md:gap-3"
          >
            <input type="hidden" name="tier" value="all" />
            <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-[11px] border border-line bg-field px-3.5 focus-within:ring-3 focus-within:ring-ring/30 md:h-11 md:gap-2.5 md:rounded-[12px] md:px-4">
              <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <span className="sr-only">Search activities</span>
              <input
                type="search"
                name="q"
                maxLength={100}
                placeholder="Search activities, venues or suburbs"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground md:text-[15px]"
              />
            </label>
            <button
              type="submit"
              className="h-10 shrink-0 rounded-[11px] bg-primary px-3.5 text-sm font-semibold text-primary-foreground md:h-11 md:rounded-[12px] md:px-5 md:text-[15px]"
            >
              Search
            </button>
          </form>

          <nav
            aria-label="Shortcuts"
            className="-mx-[18px] flex gap-2 overflow-x-auto px-[18px] [scrollbar-width:none] md:mx-0 md:flex-wrap md:justify-center md:px-0"
          >
            {SHORTCUTS.map((shortcut) => (
              <Link
                key={shortcut.label}
                href={shortcut.href}
                className="shrink-0 rounded-full border border-line bg-card px-3.5 py-[7px] text-[13px] whitespace-nowrap text-secondary-foreground hover:bg-secondary hover:text-secondary-foreground hover:no-underline md:text-sm"
              >
                {shortcut.label}
              </Link>
            ))}
          </nav>
        </div>
      </section>

      {guide ? (
        <WeeklyPicks guide={guide} rangeLabel={formatShortRange(currentWeek)} />
      ) : null}

      <div className="mx-auto flex max-w-[1120px] flex-col gap-8 px-[18px] pt-[18px] pb-8 md:gap-10 md:px-8 md:pt-8 md:pb-10">
        {comingUp.length ? (
          <HomeSection id="coming-up" title="Coming up" href={comingUpHref}>
            <DayRows rows={comingUp} />
          </HomeSection>
        ) : null}

        {everyWeek.length ? (
          <HomeSection
            id="every-week"
            title="Every week"
            href="/whats-on?tier=regular"
          >
            <DayRows rows={everyWeek} recurring />
            <Link
              href="/learn-english"
              className="self-start text-sm font-medium text-action md:text-[15px]"
            >
              Learning English? See conversation groups and classes →
            </Link>
          </HomeSection>
        ) : null}

        {exhibitions.length ? (
          <HomeSection
            id="exhibitions"
            title="Exhibitions on now"
            href="/whats-on?tier=exhibitions"
          >
            <ExhibitionGrid activities={exhibitions} />
          </HomeSection>
        ) : null}

        {hasListings ? null : (
          <p className="text-[15px] text-body">
            New listings are on the way, so check back soon.
          </p>
        )}

        <HomeSection id="where-to-eat" title="Where to eat" href="/eat">
          <ul className="grid gap-2.5 md:grid-cols-2 md:gap-3">
            {FOOD_GUIDES.map((guide) => (
              <li key={guide.slug}>
                <Link
                  href={`/eat/${guide.slug}`}
                  className="flex h-full flex-col gap-1 rounded-[14px] border bg-card p-3.5 text-foreground transition-colors hover:border-[#CFCCC4] hover:text-foreground hover:no-underline focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none md:p-4"
                >
                  <span className="text-[15px] font-semibold tracking-[-0.01em] md:text-[17px]">
                    {guide.title}
                  </span>
                  <span className="text-xs text-meta md:text-[13px]">
                    {formatCount(guide.venueSlugs.length, "place")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </HomeSection>
      </div>
    </main>
  );
}

function HomeSection({
  id,
  title,
  href,
  children,
}: {
  id: string;
  title: string;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-heading`} className="flex flex-col gap-3 md:gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id={`${id}-heading`} className="text-lg md:text-[22px]">
          {title}
        </h2>
        <Link
          href={href}
          aria-label={`See all: ${title}`}
          className="text-sm font-medium whitespace-nowrap text-action md:text-[15px]"
        >
          See all →
        </Link>
      </div>
      {children}
    </section>
  );
}

function DayRows({ rows, recurring }: { rows: DayRow[]; recurring?: boolean }) {
  return (
    <ul className="flex flex-col gap-2 md:gap-1.5">
      {rows.map(({ day, occurrence }) => (
        <li key={occurrence.date.id}>
          <ActivityRow occurrence={occurrence} day={day} recurring={recurring} />
        </li>
      ))}
    </ul>
  );
}
