# Food guides

The guides at `/eat` are static pages built from two files. There is no
database table or admin screen: every change is a pull request.

- `web/src/lib/food/venues.ts` holds each venue once, in `VENUES`, and the
  date they were all last checked, `VENUES_CHECKED_ON`.
- `web/src/lib/food/guides.ts` holds the guides, in `FOOD_GUIDES`. A guide
  lists its venues by slug in `venueSlugs`, in page order, and names its
  `topPick`.

## Add a venue

1. Add an entry to `VENUES` with a unique `slug`, `name`, `kind`, `address`,
   `bestFor`, `evidence`, `why` and `source`. Include the suburb in `address` when the venue is not
   central. Leave out "Hamilton": the maps link adds it.
2. Set `order`, `caveat` and `website` only when there is something to record.
3. Add the slug to `venueSlugs` of each guide it belongs on, after the top
   pick and in order of `evidence`, strongest first. A guide holds five or six
   venues.
4. Run `pnpm test`. It fails on a duplicate slug, a slug that matches no
   venue, a guide with too few or too many venues, venues out of order, or
   two reasons that open with the same four words.

## Choose a top pick

Each guide has one `topPick`: the place to try first, with a `reason`.

- Choose the venue with the clearest case, not the most mentions: named
  dishes, a tip someone tried and confirmed, or a clear occasion it suits.
- It is an opinion published under the site's name, so Asher confirms every
  change of top pick.
- Its slug must be the first in `venueSlugs`. The rest follow by `evidence`.
- Do not number the venues. The evidence supports a first choice, not a
  strict order.

## Fill in what sets a venue apart

- `bestFor` is one label from `BEST_FOR`: Coffee stop, Brunch, Pastries, Quick
  lunch, Takeaway, Casual dinner, Date night or Groups.
- `evidence` says how widely it is recommended. When unsure, use the weaker
  level.
  - `threads`: in more than one thread.
  - `several`: by several people in one thread.
  - `single`: in one recommendation, even if someone later agreed with it.
- `order` lists one to three dishes or drinks that people named. Leave it out
  when nobody named one.

## Write `why` and `caveat`

- Paraphrase what several people said. Never quote a comment or name a user.
- Do not write star ratings, review counts, price figures or opening hours.
  They go stale, and Google's ratings may not be republished.
- Avoid "best" and "everyone": a thread of recommendations is not a ranking.
- `why` is one or two short sentences that are only true of that venue. Do not
  open with "Several locals" or "Recommended": the evidence line says that.
  Put practical warnings here.
- `caveat` is a dissenting view only. The page labels it "Mixed views".
- `source` links the public discussion or article the reason comes from.

## Recheck the venues

Do this about every three months, for every venue in one sitting.

1. Open each venue's own site or maps listing. Confirm that it is open at the
   listed `address`.
2. Open each `source` link. If the thread is gone, find another source or
   remove the venue.
3. Check that the dishes in `order` are still on the menu. Remove any that are
   not.
4. Fix or remove what has changed, then set `VENUES_CHECKED_ON` to today's
   date, as `YYYY-MM-DD`.

## Remove a venue

1. Delete its slug from `venueSlugs` in every guide that lists it. If a guide
   drops below five venues, add another. If it was the top pick, choose a new
   one.
2. Delete its entry from `VENUES`.
