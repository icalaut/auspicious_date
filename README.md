# Auspicious date: provisional move-in search

Open [擇日.html](./擇日.html) directly in a browser. The app uses the rules in
`tongshu_population_formulas.md` supplied by the user. It runs locally or as a
static site: there are no uploads, imports, network requests, browser storage,
or server-side persistence. Reloading clears all inputs. Old browser data is
neither read nor deleted. The historical workbook file in `data/` is retained
in the repository but is not used or deployed.

The main form accepts a 24-mountain sitting/facing pair and one or more
residents' birth dates and times (HH:MM). Each search automatically runs from
the day of the search through that date plus 365 days, inclusive (366 civil dates).
All searches use UTC+08:00 standard
time; other time zones and true solar time are not supported. Residents'
natal pillars use the **calendar birth year**
as requested, not Lichun or lunar new year. Results are ordered by stars
descending, then date ascending. The application also provides:

- Each resident's birth 八字 for reference. Birth times use UTC+08:00
  standard time; year and month pillars follow calculated solar terms, and
  day and hour pillars follow the selected 子時 boundary. The birth 八字 does
  not affect search screening or scoring.
- A three-ring 三合羅盤 can fill in sitting, facing, and measured sitting
  angle from a phone compass. Inside the house, keep the phone flat with its
  top pointing outward, perpendicular to the facing wall; select 啟動, grant
  sensor permission, then select 確認. The dial rotates beneath fixed crosshairs;
  its top marks facing and its bottom marks sitting. It uses the 地盤正針 for the house direction. The dial does
  not include every traditional ring, and the sensor's north reference can
  be magnetic; no magnetic declination correction is applied. Sensors need a
  compatible phone, permission and a secure browser context; if unavailable,
  enter the house direction manually.

- Daily pillars, na-yin, mansion, clash and sha direction from the supplied
  anchors. Month construction, officers, month break and daily purple-white
  stars are limited to the documented 2027-12-01–15 interval. The 2027-12-07
  solar-term transition is shown as two sections at 16:38 UTC+08:00.
- Natal profiles and day-pillar comparisons using an independently verified
  natal year pillar. Four-pillar combinations remain pending when information
  is incomplete; the move-in search separately checks calculated day and hour
  pillars and their four-pillar combinations. The reference date defaults to
  today, and the natal pillar must be selected.
- Fixed inclusive solar windows for all 24 sitting mountains. The comparison
  date defaults to today, and the sitting mountain must be selected.
- Annual palace stars, 24 mountains, polarity and named annual flags. The
  reference chart defaults to the current UTC+08:00 calendar year and updates
  automatically at the new year until a year is selected manually. Its year
  pillar uses the selected calendar year, not a Lichun or lunar-new-year boundary.

## Provisional move-in rules

The revised document makes the solar windows a bonus, not a prerequisite.
Dates outside them remain candidates. A date is retained if at least one
segment passes the provisional checks; this is **not** final approval.
The source-specific day page and hour chart are unavailable. The interface
shows specific directional cautions and missing information without a general
review reminder on every result.

The app searches all hours of each civil date, splitting it at hour boundaries
and calculated solar-month transitions. Intervals include their
start and exclude their end. It calculates the year, month, day, and hour
pillars for each interval, with the selected 00:00 or 23:00 子時 day boundary.
Each interval's expandable detail groups its pillars, almanac, directions and
resident comparisons; the summary shows its initial-screen status and reasons.

Intervals are provisionally excluded for the calculated almanac's relevant
day/hour prohibitions, resident day/hour taboos, a full four-pillar 箭刃 or
回頭貢殺 match, or calculated monthly five-yellow in the sitting palace.
The app continues to check every resident conservatively; the selected
primary residents are labelled but are not given weaker checks. It shows
annual 太歲／歲破, annual and monthly 三煞, and sitting-palace annual and
monthly stars. The annual and monthly 三煞 sector is a conservative ±45°
warning, not an automatic release or rejection; annual 三煞 requires human
review and monthly 三煞 is an avoid-use warning. Sitting/facing are checked
separately. If a measured sitting angle is not supplied, the mountain center
is used and the result is marked pending. An angle can identify the nearest
boundary, but no unverified 兼山 threshold is inferred.

Scores are one base star, plus two for 到山 or one for 到向／三合 (strongest
only), one if all residents have a beneficial day match, and one if the same
provisionally screened hour benefits all residents. Results can range from one
to five stars. An interval's applicable day 宜 must include 入宅. Its hour 宜
must also include 入宅, except when the only exclusion reason is its absence
from hour 宜 and at least one resident has two or more hour benefits; such
intervals are identified in the result. All other screening rules still
apply, including a 吉 time-god, day and hour prohibitions, resident taboos,
four-pillar combinations, and the monthly five-yellow check. Day 宜 is
evaluated separately for each interval because it can change at a solar term or the selected
子時 boundary. The initial-screen label does not mean that the original
book or all direction rules have been verified. These are application-specific
provisional criteria, **not** a course-defined scoring system, a traditional
universal five-star scale, or evidence of a perfect date.

The bundled [lunar-javascript](https://github.com/6tail/lunar-javascript)
1.7.9 supplies calculated lunar dates, solar-term times, day/hour 宜忌,
time-gods, and monthly center stars. Month stars fly forward into the sitting
palace. This is a named computational source, not a verified copy of the
supplied 通書 or its star chart. Source lists, interval exclusions and matched
pillar positions are
shown on each candidate. The project is distributed under the MIT license;
the original license is included in `vendor/LICENSE`. The
[published guide](https://www.ososn.com/zh-TW/wiki/kanyu/jichu/zeri)
describes common exclusion and time-god practices; the user's document
supplies solar windows and natal formulas.

All results remain **pending review**: original book-specific rules and
source pages, compatibility of the calculated solar-term instants and star
rules with that book, other direction taboos, day/hour flying stars and true
solar time are not fully assessed. The source document verifies only selected examples.
There are no complete bed or ground-breaking workflows. A match, including
five stars, is not authorization to use a date.

The revised document's 2024-06-05 example says 庚戌, but its own 2027-12-01
anchor and 60-day formula produce 庚子, as does the almanac library; the user
chose to retain the formula. Thus the calculated pre-/post-芒種 officers are
危／破 rather than the document's 執／定. The 07:00–09:00 辰時 still computes
as 庚辰. The library places 芒種 at 12:09:54 UTC+08:00, close to the cited
12:10 rounded time. The conflicting course example remains pending review.

## Build and tests

Run `sh scripts/build-static.sh` to produce the static site in `dist/`; the
script removes the old generated workbook asset. Cloudflare Workers Builds can
use `npm run build` followed by `npx wrangler deploy`.

On macOS, run the focused formula tests with:

```sh
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc formulas.js tests/formulas.test.js
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc vendor/lunar.js formulas.js search.js tests/search.test.js
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc formulas.js search.js compass.js tests/compass.test.js
```
