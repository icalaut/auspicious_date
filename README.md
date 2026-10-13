# Auspicious date application

Open [擇日.html](./擇日.html) locally, or deploy the static application to
Cloudflare Workers.

## Cloudflare deployment

The Worker name is `auspicious-date`. In the Cloudflare dashboard, set the
Workers Builds commands to:

```sh
npm run build
npx wrangler deploy
```

Enter `npm run build` as the **Build command** and `npx wrangler deploy` as
the **Deploy command**. The build step creates `dist/` before Wrangler uploads
it. Workers Builds does not run the `build.command` in `wrangler.jsonc`, so
leaving the dashboard Build command empty causes Wrangler to fail because
`dist/` is missing.

The build script copies the application into `dist/index.html` for the site
root and `dist/擇日.html` for the original named URL, and includes the bundled
2027 data. Only `dist/` is uploaded; tests, repository files, and the local
Python environment are not published. The build adds no application
dependencies.

To verify the asset upload configuration without deploying:

```sh
npx wrangler deploy --dry-run
```

## Browser data

The 2027 workbooks in `data/seed-2027.json` are published as a public static
asset and loaded into a visitor's browser on first use. They are stored in that
browser's local storage/IndexedDB; the Worker does not store visitor data.
Changes made in one browser do not transfer to another browser or to a local
file opened from disk. Existing local imports do not automatically transfer to
the hosted site.

The imported 2027 almanac extraction is an OCR draft: its date records are
marked `draft`/`partial`, and its supporting notes and review issues are kept.
The bed, ground-breaking, and move-in books retain their source verification
fields; missing page or verification values remain blank and are not inferred.
These datasets are not confirmation that any date or time is suitable.

## Annual flying stars

The date-result nine-palace chart calculates its annual stars from the selected
date's solar year (changing at Lichun), using the annual center star and forward
flight across all nine palaces. It does not require or use an uploaded annual
direction chart for these star numbers. For 2027 after Lichun, nine-purple is
in the center and four-green is in the south. The separate mountain/facing
layers still use the home's period and orientation; those are not annual stars.
Hour-star entries numbered 1, 6, 8, or 9 are emphasized with a gold background,
border and bold text in every palace, without an additional indicator badge. This is a display-only
highlight, not an approval or a change to the filtering rules.

## Candidate star ratings

Retained date cards show a 1–5-star favorable-match indicator: one base star,
up to two solar-match points (to-mountain: two; to-facing or either triad: one),
one point when every person's day match has a benefit, and one point when a
retained hour benefits every person. Solar points use the strongest match,
not a sum; excluded hours and unresolved solar matches add no points.
The rating does not change filtering, ordering, or review/authorization status.
More stars mean more favorable matches, not a reviewed or approved date.
All retained result cards are displayed by date descending (latest first),
including move-in, bed, ground-breaking, and diagonal-sitting results.
This display order takes precedence over solar rank without changing filtering
or the underlying candidate data.

## Filtered date details

Each retained date displays its matching Tongshu daily details beneath the star
rating, expanded by default. The panel includes daily facts, activities and
conditions, hour excerpts, markers, events, and extra fields when present.
Missing dates show an explicit notice rather than borrowing another date's data; hour
excerpts do not replace the course's permitted hours.

The layout uses a daily-facts grid, separate activity judgments, and an
hour-excerpt table. Activities appear in compact wrapping lists under `宜` and
`忌`, without counts or the `項目：` prefix; source conditions and other judgment
categories remain intact, and empty groups are omitted.
Source labels, record IDs, evidence expanders, and review
metadata are hidden from this panel; the underlying data remains stored.
Missing fields are explicit, and secondary sections support expand-all and
collapse controls. These display changes do not alter filtering, ratings,
or the result card's pending-review/authorization status.
The hour table draws half-filled, hollow, and solid circles for the corresponding
source symbols, with accessible labels. Missing symbol/quality and restriction
values appear as empty cells; other quality text is retained.
Day markers identify special days (for example, 天臘之辰 or 諸神朝天);
date events show occurrences recorded in the almanac, with any supplied times
and notes. Both sections display names rather than internal category codes.
In extra fields, `正沖` identifies the source's clashing sexagenary year and age,
while `的呼` retains its original term without assigning an unverified meaning.
An embedded `的呼` suffix is separated for display and is not repeated when an
identical standalone value exists. Different values and incomplete text are
preserved; source records and filtering are unchanged, and no Gregorian birth
year or age correction is inferred.

## Diagonal-sitting move-in/incense filtering

For NE, SE, SW, and NW sitting houses, move-in/incense candidates come directly
from the Tongshu's original day pillars rather than a neighboring cardinal
course table. Every owner's natal-table taboos are checked first; a favorable
day match is not required. Next, annual three-sha is checked against the measured
rear/sitting degree, using the existing broad sector (45 degrees either side
of its center, inclusive boundaries) and the solar year changing at Lichun.
A blocked solar year cannot be used for move-in/incense at that sitting angle.
On a date crossing Lichun, both years must pass before retaining the whole date.

Passing dates continue through all twelve complete hour-pillar natal checks,
the existing solar-to-mountain/facing/triad date ranges, and sitting-palace hour
five-yellow exclusions. Excluded dates and hours keep their reasons. Results
remain pending review for purpose, original permitted hours, complete course,
and other mountain checks; passing these filters is not authorization.
Bed and ground-breaking diagonal workflows remain unchanged.
The solar table covers all 24 mountains. The twelve rows from `壬` through `巳`
were transcribed from the user-supplied solar-period table screenshot
(2026-10-13, 21:27:19), including both triad columns and inclusive date ranges.
They are shared by the displayed reference table and date filters; the original
twelve rows from `丙` through `亥` remain unchanged. These are fixed month/day
ranges, not newly calculated solar transit times. Missing solar-table mountains
still produce an explicit blocking message; no adjacent mountain is substituted.
