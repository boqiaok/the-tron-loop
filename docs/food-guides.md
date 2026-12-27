# Food guides

The guides at `/eat` are static pages built from two files. There is no
database table or admin screen: every change is a pull request.

- `web/src/lib/food/venues.ts` holds each venue once, in `VENUES`, and the
  date they were all last checked, `VENUES_CHECKED_ON`.
- `web/src/lib/food/guides.ts` holds the guides, in `FOOD_GUIDES`. A guide
  lists its venues by slug in `venueSlugs`, in page order.

## Add a venue

1. Add an entry to `VENUES` with a unique `slug`, `name`, `kind`, `address`,
   `why` and `source`. Include the suburb in `address` when the venue is not
   central. Leave out "Hamilton": the maps link adds it.
2. Set `caveat` and `website` only when there is one.
3. Add the slug to `venueSlugs` of each guide it belongs on. A guide holds
   five or six venues.
4. Run `pnpm test`. It fails on a duplicate slug, a slug that matches no
   venue, or a guide with too few or too many venues.

## Write `why` and `caveat`

- Paraphrase what several people said. Never quote a comment or name a user.
- Do not write star ratings, review counts, price figures or opening hours.
  They go stale, and Google's ratings may not be republished.
- Avoid "best" and "everyone": a thread of recommendations is not a ranking.
- `why` is one or two short sentences. `caveat` is a dissenting view or a
  practical warning.
- `source` links the public discussion or article the reason comes from.

## Recheck the venues

Do this about every three months, for every venue in one sitting.

1. Open each venue's own site or maps listing. Confirm that it is open at the
   listed `address`.
2. Open each `source` link. If the thread is gone, find another source or
   remove the venue.
3. Fix or remove what has changed, then set `VENUES_CHECKED_ON` to today's
   date, as `YYYY-MM-DD`.

## Remove a venue

1. Delete its slug from `venueSlugs` in every guide that lists it. If a guide
   drops below five venues, add another.
2. Delete its entry from `VENUES`.
