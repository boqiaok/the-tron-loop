/** What a venue suits. One fixed list, so labels stay consistent. */
export const BEST_FOR = [
  "Coffee stop",
  "Brunch",
  "Pastries",
  "Quick lunch",
  "Takeaway",
  "Casual dinner",
  "Date night",
  "Groups",
] as const;

export type BestFor = (typeof BEST_FOR)[number];

/**
 * How widely a venue is recommended: in more than one thread, by several
 * people in one thread, or in one recommendation. When unsure, use the weaker.
 */
export type Evidence = "threads" | "several" | "single";

export interface Venue {
  slug: string;
  name: string;
  kind: string;
  /** Street address, with the suburb when it is not central. */
  address: string;
  bestFor: BestFor;
  evidence: Evidence;
  /** One to three dishes or drinks that locals named. Omit when none were. */
  order?: readonly string[];
  /** One sentence or two, paraphrased, on what sets this venue apart. */
  why: string;
  /** A dissenting view. Shown as "Mixed views". */
  caveat?: string;
  /** The public discussion the recommendation comes from. */
  source: { label: string; url: string };
  website?: string;
}

/** The day every venue below was last checked. See docs/food-guides.md. */
export const VENUES_CHECKED_ON = "2026-12-28";

const COFFEE_THREAD = {
  label: "Coffee thread",
  url: "https://www.reddit.com/r/thetron/comments/1whmy4q/wheres_the_best_coffee/",
};
const MUST_TRY_THREAD = {
  label: "Must-try spots thread",
  url: "https://www.reddit.com/r/thetron/comments/1s22xjd/best_eats_in_hamilton_share_your_must_try_spots/",
};
const FAVOURITES_THREAD = {
  label: "Favourite places thread",
  url: "https://www.reddit.com/r/thetron/comments/1ux1i7y/wheres_your_favourite_place_to_eat_in_hamilton/",
};
const PIE_THREAD = {
  label: "Pie thread",
  url: "https://www.reddit.com/r/thetron/comments/1u9s82h/best_pie_in_hamilton/",
};
const FISH_AND_CHIPS_THREAD = {
  label: "Fish and chips thread",
  url: "https://www.reddit.com/r/thetron/comments/1t1hxv4/best_fish_and_chips_in_hamilton/",
};
const INDIAN_THREAD = {
  label: "Indian thread",
  url: "https://www.reddit.com/r/thetron/comments/1tjvj2x/whats_your_goto_indian_restaurant_in_hamilton/",
};

export const VENUES: readonly Venue[] = [
  {
    slug: "rocket-coffee-roasters",
    name: "Rocket Coffee Roasters",
    kind: "Coffee roaster",
    address: "302 Barton St",
    bestFor: "Coffee stop",
    evidence: "several",
    why: "Go when the coffee itself is the point, rather than brunch or cake.",
    source: COFFEE_THREAD,
  },
  {
    slug: "brown-lightning-bros",
    name: "Brown Lightning Bros (Raglan Roast)",
    kind: "Coffee",
    address: "539 Te Rapa Rd",
    bestFor: "Coffee stop",
    evidence: "threads",
    why: "Up in Te Rapa, away from the central cafes, and praised for its atmosphere as well as its coffee.",
    source: COFFEE_THREAD,
  },
  {
    slug: "kopi-cafe",
    name: "Kopi Cafe",
    kind: "Cafe",
    address: "Riverbank Lane, 298 Victoria St",
    bestFor: "Coffee stop",
    evidence: "threads",
    order: ["muffins"],
    why: "Friendly staff come up alongside the coffee, and there are meals if you want more than a cup.",
    source: COFFEE_THREAD,
  },
  {
    slug: "la-promesse-bake-house",
    name: "La Promesse Bake House",
    kind: "French bakery",
    address: "5 Ward St",
    bestFor: "Pastries",
    evidence: "several",
    order: ["pain au chocolat"],
    why: "French baking is the draw, and locals praise the service along with the pastries.",
    source: FAVOURITES_THREAD,
  },
  {
    slug: "cream-eatery",
    name: "Cream Eatery",
    kind: "Cafe",
    address: "14 Garden Place",
    bestFor: "Quick lunch",
    evidence: "single",
    order: ["smash burger", "cake"],
    why: "Right on Garden Place, it covers lunch, coffee and cake in one stop.",
    source: MUST_TRY_THREAD,
  },
  {
    slug: "hayes-common",
    name: "Hayes Common",
    kind: "Brunch",
    address: "33 Jellicoe Dr",
    bestFor: "Brunch",
    evidence: "several",
    why: "Brunch is what locals send people here for.",
    caveat: "Some locals think it is not as good as it was.",
    source: MUST_TRY_THREAD,
    website: "https://www.hayescommon.co.nz/",
  },
  {
    slug: "shanxi-noodles",
    name: "Shanxi Noodles",
    kind: "Chinese noodles",
    address: "17 Edinburgh Rd, Hillcrest",
    bestFor: "Quick lunch",
    evidence: "several",
    order: ["spicy beef thick noodles", "tofu"],
    why: "Close to the university in Hillcrest, with noodles as the main event.",
    source: MUST_TRY_THREAD,
  },
  {
    slug: "i-japanese-cafe",
    name: "i Japanese Cafe",
    kind: "Japanese lunch",
    address: "567 Victoria St",
    bestFor: "Quick lunch",
    evidence: "several",
    order: ["chicken katsu"],
    why: "The portions and the value get specific praise, not just the katsu.",
    source: MUST_TRY_THREAD,
  },
  {
    slug: "bite-the-pie",
    name: "Bite The Pie Bakery & Café",
    kind: "Pies",
    address: "39A Vercoe Rd, Beerescourt",
    bestFor: "Quick lunch",
    evidence: "single",
    order: ["brisket double cheese pie", "brisket jalapeño pie"],
    why: "Brisket is the filling to look for, at a bakery out in Beerescourt.",
    source: PIE_THREAD,
  },
  {
    slug: "northend-foodbar",
    name: "NorthEnd FoodBar & Bakery",
    kind: "Pies and bakery",
    address: "707 Te Rapa Rd",
    bestFor: "Takeaway",
    evidence: "several",
    order: ["steak and mushroom pie"],
    why: "A pie stop on Te Rapa Rd where more than one flavour gets a mention.",
    source: PIE_THREAD,
  },
  {
    slug: "lunchbar-eighty8",
    name: "Lunchbar Eighty8",
    kind: "Lunch bar",
    address: "88 Rimu St, Maeroa",
    bestFor: "Quick lunch",
    evidence: "several",
    order: ["boil-up pie"],
    why: "The only boil-up pie in these guides, and locals talk about its seafood too.",
    source: PIE_THREAD,
  },
  {
    slug: "ts-takeaways",
    name: "T&S Takeaways",
    kind: "Fish and chips",
    address: "447 Grey St, Hamilton East",
    bestFor: "Takeaway",
    evidence: "threads",
    order: ["fish and chips"],
    why: "It comes up in general food threads, not only the fish and chips one. Gluten-free fish and chips get a mention, but confirm with the shop.",
    caveat: "Opinions differ on the price and the experience.",
    source: FISH_AND_CHIPS_THREAD,
  },
  {
    slug: "penang-street-food",
    name: "Penang Street Food",
    kind: "Malaysian",
    address: "941A Victoria St",
    bestFor: "Casual dinner",
    evidence: "several",
    order: ["laksa", "char kway teow", "nasi lemak"],
    why: "Malaysian staples are the draw, from noodle soup to coconut rice.",
    source: MUST_TRY_THREAD,
  },
  {
    slug: "rice-rice-baby",
    name: "Rice Rice Baby",
    kind: "Vietnamese",
    address: "21/20 Clyde St, Hamilton East",
    bestFor: "Quick lunch",
    evidence: "several",
    order: ["bánh mì"],
    why: "An easygoing room and fair prices come up alongside the food.",
    source: FAVOURITES_THREAD,
  },
  {
    slug: "waikato-udon",
    name: "Waikato Udon",
    kind: "Japanese udon",
    address: "395 Grey St",
    bestFor: "Casual dinner",
    evidence: "several",
    order: ["udon"],
    why: "Family-run, and the people who recommend it mention that as well as the noodles.",
    source: MUST_TRY_THREAD,
  },
  {
    slug: "japanese-donburi-ya",
    name: "Japanese Donburi-Ya",
    kind: "Japanese rice bowls",
    address: "789 Victoria St",
    bestFor: "Quick lunch",
    evidence: "single",
    order: ["katsu donburi"],
    why: "A weekday lunch choice rather than a dinner one, built around rice bowls. Check that it is open before you go.",
    source: FAVOURITES_THREAD,
  },
  {
    slug: "breeze-indian-restaurant",
    name: "Breeze Indian Restaurant",
    kind: "Indian",
    address: "16 Hood St",
    bestFor: "Casual dinner",
    evidence: "single",
    order: ["butter chicken", "lamb rogan josh", "garlic naan"],
    why: "One local followed the Indian thread’s advice, then reported back happy.",
    source: INDIAN_THREAD,
  },
  {
    slug: "thyme-square",
    name: "Thyme Square",
    kind: "Dinner",
    address: "259 Grey St",
    bestFor: "Date night",
    evidence: "threads",
    why: "The smarter dinner on this list, so save it for a night that matters.",
    source: FAVOURITES_THREAD,
  },
  {
    slug: "gothenburg",
    name: "Gothenburg",
    kind: "Dinner",
    address: "17 Grantham St",
    bestFor: "Groups",
    evidence: "threads",
    why: "Bring a group and a bigger budget: locals name it for shared celebrations and put it at the pricier end.",
    source: FAVOURITES_THREAD,
  },
  {
    slug: "el-mexicano-zapata-cantina",
    name: "El Mexicano Zapata Cantina",
    kind: "Mexican",
    address: "211 Victoria St",
    bestFor: "Casual dinner",
    evidence: "threads",
    order: ["nachos"],
    why: "Nachos come up again and again when locals talk about this cantina.",
    source: MUST_TRY_THREAD,
  },
  {
    slug: "mr-pickles",
    name: "Mr. Pickles",
    kind: "Shared plates",
    address: "Riverbank Lane, 298 Victoria St",
    bestFor: "Groups",
    evidence: "several",
    why: "Come to share: the food suits a table that wants to try a bit of everything.",
    caveat: "Some report uneven service.",
    source: MUST_TRY_THREAD,
  },
  {
    slug: "last-place-bar",
    name: "Last Place Bar",
    kind: "Burgers and bar",
    address: "54 Collingwood St",
    bestFor: "Casual dinner",
    evidence: "several",
    order: ["smash burger"],
    why: "A burger and a bar in the same place, for a less formal night out.",
    source: FAVOURITES_THREAD,
  },
];

/** A Google Maps search for the venue. Needs no API key. */
export function getMapsUrl(venue: Pick<Venue, "name" | "address">): string {
  const query = `${venue.name}, ${venue.address}, Hamilton, New Zealand`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
