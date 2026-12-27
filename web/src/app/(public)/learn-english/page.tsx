import type { Metadata } from "next";
import Link from "next/link";

import { EnglishGuide } from "@/components/english/english-guide";
import { getRegularActivities } from "@/lib/api/activities";

export const dynamic = "force-dynamic";

const ENGLISH_TOPIC = "english";

export const metadata: Metadata = {
  title: "Learn English in Hamilton: conversation groups and classes",
  description:
    "Free and low-cost English conversation groups in Hamilton, open to everyone including international students. Days, times and venues in one place.",
  alternates: { canonical: "/learn-english" },
};

export default async function LearnEnglishPage() {
  const activities = (await getRegularActivities()).filter((activity) =>
    activity.tags.some((tag) => tag.slug === ENGLISH_TOPIC),
  );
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
              ? "One weekly group"
              : `${activities.length} weekly groups`}{" "}
            where you can practise speaking with real people. All are open to
            everyone, including international students and visitors, whatever
            your visa. Times can change, so check with the organiser before
            you go.
          </p>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1120px] flex-col gap-6 px-[18px] pt-6 pb-12 md:px-8 md:pb-16">
        <h2 className="sr-only">Weekly English groups</h2>
        {activities.length ? (
          <EnglishGuide
            activities={activities}
            renderedAt={new Date().toISOString()}
          />
        ) : (
          <p className="text-[15px] text-secondary-foreground">
            There are no English groups listed right now.
          </p>
        )}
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
