import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { WhatsOnExplorer } from "@/components/whats-on/whats-on-explorer";
import {
  EMPTY_FILTERS,
  getDefaultTier,
  parseFilters,
  parseScope,
  toSearchParams,
  type SearchParams,
} from "@/lib/activities/filters";
import { getAdjacentWeeks, resolveWeek } from "@/lib/activities/whats-on-week";
import {
  getActivities,
  getActivityFilterOptions,
  getRegularActivities,
} from "@/lib/api/activities";
import { getWeeklyGuide } from "@/lib/api/weekly-guides";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const params = await searchParams;
  const scope = parseScope(params);
  const week = Array.isArray(params.week) ? params.week[0] : params.week;
  const resolved = resolveWeek(scope, week);
  if (!resolved) notFound();
  // The page makes the same request, and Next.js sends it once per render.
  const { tiers } = await getActivityFilterOptions(resolved.range);
  const defaultTier = getDefaultTier(tiers);
  const { tier } = parseFilters(params, defaultTier);
  // Filters narrow the same listing, so only the scope, week and tier are canonical.
  const query = toSearchParams(
    scope,
    week,
    { ...EMPTY_FILTERS, tier },
    defaultTier,
  ).toString();
  const canonical = query ? `/whats-on?${query}` : "/whats-on";

  return tier === "regular"
    ? {
        title: "Every week in Hamilton",
        description:
          "Library sessions, clubs, English conversation groups and classes that run every week around Hamilton.",
        alternates: { canonical },
      }
    : {
        title: "What’s on",
        description:
          "Browse this week’s highlights, weekly sessions and exhibitions around Hamilton.",
        alternates: { canonical },
      };
}

export default async function WhatsOnPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const scope = parseScope(params);
  const week = Array.isArray(params.week) ? params.week[0] : params.week;
  const resolved = resolveWeek(scope, week);
  if (!resolved) notFound();
  const { range, slug } = resolved;
  const options = await getActivityFilterOptions(range);
  const defaultTier = getDefaultTier(options.tiers);
  const filters = parseFilters(params, defaultTier);
  if (filters.when === "today" && scope !== "this-week") filters.when = undefined;
  const [initialPage, recurring, picks] = await Promise.all([
    getActivities(range, filters),
    // Weekly-rule activities run every week, so they join the weekly sessions.
    getRegularActivities(),
    getWeeklyGuide(slug),
  ]);

  return (
    <WhatsOnExplorer
      key={`${scope}-${slug}`}
      data={{
        scope,
        week: slug,
        range,
        adjacent: getAdjacentWeeks(scope, slug),
        initialPage,
        options,
        defaultTier,
        recurring,
        pickIds: picks?.items.map((item) => item.activity.id) ?? [],
      }}
      initialFilters={filters}
    />
  );
}
