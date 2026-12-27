export interface Venue {
  slug: string;
  name: string;
  kind: string;
  /** Street address, with the suburb when it is not central. */
  address: string;
  /** One sentence or two on why locals recommend it, paraphrased. */
  why: string;
  /** A dissenting view or a practical warning. */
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
    why: "Named by several locals in the city’s coffee thread. Go when the coffee itself is the point.",
    source: COFFEE_THREAD,
  },
  {
    slug: "brown-lightning-bros",
    name: "Brown Lightning Bros (Raglan Roast)",
    kind: "Coffee",
    address: "539 Te Rapa Rd",
    why: "Recommended in more than one local thread for its coffee and its relaxed room.",
    source: COFFEE_THREAD,
  },
  {
    slug: "kopi-cafe",
    name: "Kopi Cafe",
    kind: "Cafe",
    address: "Riverbank Lane, 298 Victoria St",
    why: "Recommended across threads for coffee, muffins, food and friendly staff.",
    source: COFFEE_THREAD,
  },
  {
    slug: "la-promesse-bake-house",
    name: "La Promesse Bake House",
    kind: "French bakery",
    address: "5 Ward St",
    why: "Locals recommend the pastries and the service, and name the pain au chocolat.",
    source: FAVOURITES_THREAD,
  },
  {
    slug: "cream-eatery",
    name: "Cream Eatery",
    kind: "Cafe",
    address: "14 Garden Place",
    why: "Recommended for lunch with coffee and cake. The smash burger gets a mention too.",
    source: MUST_TRY_THREAD,
  },
  {
    slug: "hayes-common",
    name: "Hayes Common",
    kind: "Brunch",
    address: "33 Jellicoe Dr",
    why: "Several locals recommend it for brunch.",
    caveat: "Some locals think it is not as good as it was.",
    source: MUST_TRY_THREAD,
    website: "https://www.hayescommon.co.nz/",
  },
  {
    slug: "shanxi-noodles",
    name: "Shanxi Noodles",
    kind: "Chinese noodles",
    address: "17 Edinburgh Rd, Hillcrest",
    why: "Several locals recommend the noodles and tofu, and name the spicy beef thick noodles. It is close to the university.",
    source: MUST_TRY_THREAD,
  },
  {
    slug: "i-japanese-cafe",
    name: "i Japanese Cafe",
    kind: "Japanese lunch",
    address: "567 Victoria St",
    why: "Often named for a Japanese lunch, with praise for the chicken katsu, the portions and the value.",
    source: MUST_TRY_THREAD,
  },
  {
    slug: "bite-the-pie",
    name: "Bite The Pie Bakery & Café",
    kind: "Pies",
    address: "39A Vercoe Rd, Beerescourt",
    why: "Locals name the brisket double cheese and brisket jalapeño pies, and one who followed the tip came back to agree.",
    source: PIE_THREAD,
  },
  {
    slug: "northend-foodbar",
    name: "NorthEnd FoodBar & Bakery",
    kind: "Pies and bakery",
    address: "707 Te Rapa Rd",
    why: "Several locals recommend it in the pie thread, steak and mushroom by name.",
    source: PIE_THREAD,
  },
  {
    slug: "lunchbar-eighty8",
    name: "Lunchbar Eighty8",
    kind: "Lunch bar",
    address: "88 Rimu St, Maeroa",
    why: "Recommended by several locals, and known for its boil-up pie.",
    source: PIE_THREAD,
  },
  {
    slug: "ts-takeaways",
    name: "T&S Takeaways",
    kind: "Fish and chips",
    address: "447 Grey St, Hamilton East",
    why: "Recommended in both the fish and chips thread and the general food threads, with gluten-free fish and chips mentioned.",
    caveat:
      "Opinions on price differ. Confirm gluten-free options with the shop.",
    source: FISH_AND_CHIPS_THREAD,
  },
  {
    slug: "penang-street-food",
    name: "Penang Street Food",
    kind: "Malaysian",
    address: "941A Victoria St",
    why: "Several diners recommend it, naming the laksa, char kway teow and nasi lemak.",
    source: MUST_TRY_THREAD,
  },
  {
    slug: "rice-rice-baby",
    name: "Rice Rice Baby",
    kind: "Vietnamese",
    address: "21/20 Clyde St, Hamilton East",
    why: "Several locals recommend it for bánh mì, fair prices and an easygoing room.",
    source: FAVOURITES_THREAD,
  },
  {
    slug: "waikato-udon",
    name: "Waikato Udon",
    kind: "Japanese udon",
    address: "395 Grey St",
    why: "Recommended independently by several locals for its udon and its family-run feel.",
    source: MUST_TRY_THREAD,
  },
  {
    slug: "japanese-donburi-ya",
    name: "Japanese Donburi-Ya",
    kind: "Japanese rice bowls",
    address: "789 Victoria St",
    why: "A lunch pick for donburi and katsu.",
    caveat: "Locals say it mainly opens for weekday lunch.",
    source: FAVOURITES_THREAD,
  },
  {
    slug: "breeze-indian-restaurant",
    name: "Breeze Indian Restaurant",
    kind: "Indian",
    address: "16 Hood St",
    why: "A local took the thread’s advice and reported back happy, naming the butter chicken, lamb rogan josh and garlic naan.",
    source: INDIAN_THREAD,
  },
  {
    slug: "thyme-square",
    name: "Thyme Square",
    kind: "Dinner",
    address: "259 Grey St",
    why: "Recommended in more than one thread as a smarter dinner for a date or a celebration.",
    source: FAVOURITES_THREAD,
  },
  {
    slug: "gothenburg",
    name: "Gothenburg",
    kind: "Dinner",
    address: "17 Grantham St",
    why: "Named in several local threads as a place for a group dinner.",
    caveat: "Locals put it at the pricier end.",
    source: FAVOURITES_THREAD,
  },
  {
    slug: "el-mexicano-zapata-cantina",
    name: "El Mexicano Zapata Cantina",
    kind: "Mexican",
    address: "211 Victoria St",
    why: "Recommended in more than one thread. The nachos come up again and again.",
    source: MUST_TRY_THREAD,
  },
  {
    slug: "mr-pickles",
    name: "Mr. Pickles",
    kind: "Shared plates",
    address: "Riverbank Lane, 298 Victoria St",
    why: "Several locals recommend the food for a shared dinner.",
    caveat: "Some report uneven service.",
    source: MUST_TRY_THREAD,
  },
  {
    slug: "last-place-bar",
    name: "Last Place Bar",
    kind: "Burgers and bar",
    address: "54 Collingwood St",
    why: "The smash burger is named in several local comments.",
    source: FAVOURITES_THREAD,
  },
];

/** A Google Maps search for the venue. Needs no API key. */
export function getMapsUrl(venue: Pick<Venue, "name" | "address">): string {
  const query = `${venue.name}, ${venue.address}, Hamilton, New Zealand`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
