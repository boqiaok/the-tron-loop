import type { Metadata } from "next";

import { HomePage } from "@/components/home/home-page";
import { EMPTY_FILTERS } from "@/lib/activities/filters";
import {
  getComingUpHref,
  listComingUp,
  listEveryWeek,
  listShortcuts,
} from "@/lib/activities/home-sections";
import { addRecurringCounts, splitByTerm } from "@/lib/activities/weekly-sessions";
import {
  getActivities,
  getActivityFilterOptions,
  getRegularActivities,
} from "@/lib/api/activities";
import { getWeeklyGuide } from "@/lib/api/weekly-guides";
import { getWeekRange, getWeekSlug } from "@/lib/dates/week-range";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "What’s on in Hamilton this week",
  description:
    "Things to do in Hamilton: events coming up this week and next, weekly sessions, exhibitions on now and local tips on where to eat.",
  alternates: { canonical: "/" },
};

const COMING_UP_ROWS = 8;
const EVERY_WEEK_ROWS = 4;
const EXHIBITION_CARDS = 4;

export default async function Home() {
  const currentWeek = getWeekRange(0);
  const nextWeek = getWeekRange(1);
  const highlights = { ...EMPTY_FILTERS, tier: "highlights" as const };
  // The API lists one week per query. Each asks for more than is shown because
  // several listings can fold into one row.
  const [thisWeekPage, nextWeekPage, regular, exhibitions, guide, options] =
    await Promise.all([
      getActivities(currentWeek, highlights, { limit: 50 }),
      getActivities(nextWeek, highlights, { limit: 50 }),
      getRegularActivities(),
      getActivities(
        currentWeek,
        { ...EMPTY_FILTERS, tier: "exhibitions" },
        { limit: EXHIBITION_CARDS },
      ),
      getWeeklyGuide(getWeekSlug(currentWeek)),
      getActivityFilterOptions(currentWeek),
    ]);
  // Groups between terms are not something to go to this week.
  const weekly = splitByTerm(regular).running;
  const family = addRecurringCounts(options.categories, weekly).find(
    (item) => item.category === "family",
  );

  return (
    <HomePage
      guide={guide?.items.length ? guide : null}
      currentWeek={currentWeek}
      shortcuts={listShortcuts({
        family: family?.count ?? 0,
        everyWeek: options.tiers.regular + weekly.length,
        exhibitions: options.tiers.exhibitions,
      })}
      comingUp={listComingUp(
        [...thisWeekPage.items, ...nextWeekPage.items],
        COMING_UP_ROWS,
      )}
      comingUpHref={getComingUpHref(thisWeekPage.total)}
      everyWeek={listEveryWeek(weekly, EVERY_WEEK_ROWS)}
      exhibitions={exhibitions.items}
    />
  );
}
