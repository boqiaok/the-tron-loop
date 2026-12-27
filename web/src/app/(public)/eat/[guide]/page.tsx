import { format, parseISO } from "date-fns";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { TopPickCard, VenueCard } from "@/components/food/venue-card";
import { FOOD_GUIDES, getGuide } from "@/lib/food/guides";
import { getVenueListJsonLd } from "@/lib/food/structured-data";
import { VENUES_CHECKED_ON } from "@/lib/food/venues";

export const dynamicParams = false;

type Params = Promise<{ guide: string }>;

export function generateStaticParams() {
  return FOOD_GUIDES.map(({ slug }) => ({ guide: slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const found = getGuide((await params).guide);
  if (!found) notFound();

  return {
    title: found.guide.metaTitle,
    description: found.guide.description,
    alternates: { canonical: `/eat/${found.guide.slug}` },
  };
}

export default async function FoodGuidePage({ params }: { params: Params }) {
  const found = getGuide((await params).guide);
  if (!found) notFound();
  const { guide, venues } = found;
  const [topPick, ...otherVenues] = venues;

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getVenueListJsonLd(venues)).replace(
            /</g,
            "\\u003c",
          ),
        }}
      />
      <section className="border-b bg-card">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-4 px-[18px] py-10 md:px-8 md:py-14">
          <span className="text-sm font-semibold tracking-[0.12em] text-muted-foreground">
            Places to eat
          </span>
          <h1 className="text-[32px] leading-[1.06] tracking-[-0.035em] md:text-[48px] md:leading-[1.02]">
            {guide.title}
          </h1>
          <p className="max-w-[680px] text-base leading-[1.7] text-body md:text-[17px]">
            {guide.intro}
          </p>
          <p className="max-w-[680px] text-[15px] text-secondary-foreground">
            <span className="font-medium">
              Last checked {format(parseISO(VENUES_CHECKED_ON), "d MMMM yyyy")}
            </span>
            . Places move and close, so confirm details with the venue before
            you go.
          </p>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1120px] flex-col gap-8 px-[18px] pt-6 pb-12 md:px-8 md:pb-16">
        <ul className="grid gap-3 md:grid-cols-2 md:gap-4">
          <li className="md:col-span-2">
            <TopPickCard
              venue={topPick}
              reason={guide.topPick.reason}
              guide={guide.slug}
            />
          </li>
          {otherVenues.map((venue) => (
            <li key={venue.slug}>
              <VenueCard venue={venue} guide={guide.slug} />
            </li>
          ))}
        </ul>
        <nav aria-label="Other food guides" className="flex flex-col gap-2 text-[15px]">
          <h2 className="text-lg">More places to eat</h2>
          <ul className="flex flex-col gap-2">
            {FOOD_GUIDES.filter((other) => other.slug !== guide.slug).map(
              (other) => (
                <li key={other.slug}>
                  <Link
                    href={`/eat/${other.slug}`}
                    className="font-medium text-action"
                  >
                    {other.title}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>
      </div>
    </main>
  );
}
