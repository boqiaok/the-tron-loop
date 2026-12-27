import type { Metadata } from "next";
import Link from "next/link";

import { formatCount } from "@/lib/activities/format";
import { FOOD_GUIDES, getTopPick } from "@/lib/food/guides";

export const metadata: Metadata = {
  title: "Where to eat in Hamilton: short guides from local tips",
  description:
    "Four short guides to eating in Hamilton, New Zealand: coffee and bakeries, cheap eats, Asian food and dinner. Every pick links to where locals recommended it.",
  alternates: { canonical: "/eat" },
};

export default function EatPage() {
  return (
    <main>
      <section className="border-b bg-card">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-4 px-[18px] py-10 md:px-8 md:py-14">
          <span className="text-sm font-semibold tracking-[0.12em] text-muted-foreground">
            Places to eat
          </span>
          <h1 className="text-[32px] leading-[1.06] tracking-[-0.035em] md:text-[48px] md:leading-[1.02]">
            Where to eat in Hamilton
          </h1>
          <p className="max-w-[680px] text-base leading-[1.7] text-body md:text-[17px]">
            Short lists of places that locals recommend to each other. Each one
            says why it was picked and links to the community discussion the
            recommendation comes from, so you can judge for yourself.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1120px] px-[18px] pt-6 pb-12 md:px-8 md:pb-16">
        <ul className="grid gap-3 md:grid-cols-2 md:gap-4">
          {FOOD_GUIDES.map((guide) => (
            <li key={guide.slug}>
              <Link
                href={`/eat/${guide.slug}`}
                className="flex h-full flex-col gap-2 rounded-[14px] border bg-card p-[18px] text-foreground transition-colors hover:border-[#CFCCC4] hover:text-foreground hover:no-underline focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none md:p-5"
              >
                <h2 className="text-[19px] leading-[1.25] md:text-[21px]">
                  {guide.title}
                </h2>
                <p className="text-[15px] leading-[1.6] text-body">
                  {guide.intro}
                </p>
                <p className="mt-auto pt-1 text-[15px] font-medium">
                  <span className="text-action-hover">Top pick:</span>{" "}
                  {getTopPick(guide).name}
                </p>
                <span className="text-sm text-meta">
                  {formatCount(guide.venueSlugs.length, "place")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
