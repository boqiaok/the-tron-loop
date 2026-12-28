import type { Metadata } from "next";
import Link from "next/link";

import { EnglishGuide } from "@/components/english/english-guide";
import { activityHref } from "@/components/activities/activity-row";
import { formatSeriesEnd } from "@/lib/activities/detail";
import { formatVenue } from "@/lib/activities/format";
import { getSeriesEnd } from "@/lib/activities/occurrences";
import { splitByTerm } from "@/lib/activities/weekly-sessions";
import { getRegularActivities } from "@/lib/api/activities";

export const dynamic = "force-dynamic";

const ENGLISH_TOPIC = "english";

export const metadata: Metadata = {
  title: "Learn English in Hamilton: conversation groups and classes",
  description:
    "Free and low-cost English conversation groups in Hamilton, open whatever your visa, including to international students. Days, times and venues in one place.",
  alternates: { canonical: "/learn-english" },
};

export default async function LearnEnglishPage() {
  const english = (await getRegularActivities()).filter((activity) =>
    activity.tags.some((tag) => tag.slug === ENGLISH_TOPIC),
  );
  // Groups that follow school terms stop for the holidays. They stay on the
  // page, apart from the groups a learner can go to this week.
  const { running: activities, onBreak } = splitByTerm(english);
  return (
    <main>
      <section className="border-b bg-card">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-4 px-[18px] py-7 md:px-8 md:py-10">
          <span className="text-sm font-semibold tracking-[0.12em] text-muted-foreground">
            Conversation groups and classes
          </span>
          <h1 className="text-[32px] leading-[1.06] tracking-[-0.035em] md:text-[48px] md:leading-[1.02]">
            Learn English in Hamilton
          </h1>
          <p className="max-w-[680px] text-base leading-[1.7] text-body md:text-[17px]">
            {activities.length === 1
              ? "One weekly group is"
              : `${activities.length} weekly groups are`}{" "}
            meeting now, where you can practise speaking with real people.
            None asks about your visa, so international students and visitors
            are welcome. A few are for women only, and each listing says so.
            Times can change, so check with the organiser before you go.
          </p>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1120px] flex-col gap-6 px-[18px] pt-6 pb-12 md:px-8 md:pb-16">
        <h2 className="sr-only">Weekly English groups</h2>
        {activities.length && onBreak.length ? (
          <p className="rounded-[10px] border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm leading-[1.5] text-amber-900">
            Some groups have stopped for the holidays. The ones below have not
            announced a break, but confirm with the organiser before you go.
          </p>
        ) : null}
        {activities.length ? (
          <EnglishGuide
            activities={activities}
            renderedAt={new Date().toISOString()}
          />
        ) : (
          <p className="text-[15px] text-secondary-foreground">
            No English groups are meeting right now.
          </p>
        )}
        {onBreak.length ? (
          <section aria-labelledby="on-break" className="flex flex-col gap-2">
            <h2 id="on-break" className="text-lg md:text-xl">
              On a break
            </h2>
            <p className="text-[15px] text-secondary-foreground">
              These groups have stopped for the holidays. Check with the
              organiser for when they start again.
            </p>
            <ul className="flex flex-col gap-2">
              {onBreak.map((activity) => {
                const end = activity.dates
                  .map(getSeriesEnd)
                  .filter((value) => value !== null)
                  .sort()
                  .at(-1);
                return (
                  <li key={activity.id}>
                    <Link
                      href={activityHref(activity.slug)}
                      className="flex flex-col gap-0.5 rounded-[12px] border border-dashed bg-card px-3.5 py-3 text-foreground hover:text-foreground hover:no-underline md:flex-row md:items-baseline md:justify-between md:gap-4"
                    >
                      <span className="flex flex-col gap-0.5">
                        <span className="text-[15px] font-semibold md:text-base">
                          {activity.title}
                        </span>
                        <span className="text-[13px] text-muted-foreground">
                          {formatVenue(activity)}
                        </span>
                      </span>
                      {end ? (
                        <span className="shrink-0 text-[13px] text-secondary-foreground">
                          Last met {formatSeriesEnd(end)}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
        <p className="text-[15px] text-secondary-foreground">
          Know a group that is missing?{" "}
          <Link href="/about" className="font-medium text-action">
            Let me know
          </Link>
          , or browse{" "}
          <Link href="/whats-on?tier=regular" className="font-medium text-action">
            every weekly session
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
