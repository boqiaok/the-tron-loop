import { VENUES, type Venue } from "./venues";

export interface FoodGuide {
  slug: "coffee" | "cheap-eats" | "asian" | "dinner";
  /** The page's h1. */
  title: string;
  metaTitle: string;
  /** The meta description. */
  description: string;
  intro: string;
  venueSlugs: readonly string[];
}

export const FOOD_GUIDES: readonly FoodGuide[] = [
  {
    slug: "coffee",
    title: "Coffee and bakeries in Hamilton",
    metaTitle: "Coffee and bakeries in Hamilton: cafes locals recommend",
    description:
      "Coffee roasters, cafes and a French bakery that Hamilton locals recommend, with addresses, the reason for each pick and a link to where it came from.",
    intro:
      "Roasters for when the coffee matters most, cafes for a slow brunch, and a French bakery for pastries. Each one was recommended by people who live here.",
    venueSlugs: [
      "rocket-coffee-roasters",
      "brown-lightning-bros",
      "kopi-cafe",
      "la-promesse-bake-house",
      "cream-eatery",
      "hayes-common",
    ],
  },
  {
    slug: "cheap-eats",
    title: "Cheap eats in Hamilton",
    metaTitle: "Cheap eats in Hamilton: noodles, pies and takeaways",
    description:
      "Casual lunches and takeaways that Hamilton locals recommend: noodles, Japanese lunches, pies, and fish and chips, with addresses and the reason for each.",
    intro:
      "Casual lunch and takeaway places rather than sit-down dinners: noodles near the university, a Japanese lunch in town, three stops for pies, and fish and chips in Hamilton East. Menus change, so check the price when you order.",
    venueSlugs: [
      "shanxi-noodles",
      "i-japanese-cafe",
      "bite-the-pie",
      "northend-foodbar",
      "lunchbar-eighty8",
      "ts-takeaways",
    ],
  },
  {
    slug: "asian",
    title: "Asian food in Hamilton",
    metaTitle: "Asian food in Hamilton: Malaysian, Japanese, Indian and more",
    description:
      "Malaysian, Vietnamese, Japanese, Chinese and Indian places that Hamilton locals recommend, with addresses, dishes to look for and a link to each source.",
    intro:
      "Laksa, bánh mì, udon, donburi, noodles and butter chicken. These are the Malaysian, Vietnamese, Japanese, Chinese and Indian places that locals name when someone asks, with the dishes they mention.",
    venueSlugs: [
      "penang-street-food",
      "rice-rice-baby",
      "waikato-udon",
      "shanxi-noodles",
      "japanese-donburi-ya",
      "breeze-indian-restaurant",
    ],
  },
  {
    slug: "dinner",
    title: "Dinner in Hamilton: date nights and celebrations",
    metaTitle: "Dinner in Hamilton: date nights and celebrations",
    description:
      "Where Hamilton locals suggest going for a date, a birthday or a group dinner, with addresses, the reason for each pick and any warnings worth knowing.",
    intro:
      "Places for a date, a birthday or a table of friends, from a smarter dinner to shared plates and a burger at the bar. Book ahead if the night matters.",
    venueSlugs: [
      "thyme-square",
      "gothenburg",
      "el-mexicano-zapata-cantina",
      "mr-pickles",
      "last-place-bar",
    ],
  },
];

export function getGuide(
  slug: string,
): { guide: FoodGuide; venues: Venue[] } | undefined {
  const guide = FOOD_GUIDES.find((item) => item.slug === slug);
  if (!guide) return undefined;
  const venues = guide.venueSlugs.flatMap((venueSlug) =>
    VENUES.filter((venue) => venue.slug === venueSlug),
  );
  return { guide, venues };
}
