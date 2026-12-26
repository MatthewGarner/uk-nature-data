# Methods: how every derived figure is made

This file records each transformation from raw open data to a number or shape on the site.
Each method lists its **inputs**, **steps**, **fixed parameters**, **checks** (with the result
of the latest run) and **caveats**. A figure only goes on the site if its checks pass and it
is marked *robust* below. Scripts live in `scripts/`; check outputs live in `derived/checks/`.

Rule of thumb used throughout: a result counts as **robust** only if (1) its direction is the
same under every reasonable alternative choice we tried, and (2) its 95% uncertainty interval
excludes "no change". Anything else is shown, if at all, as "uncertain", never as a finding.

---

## Sources (raw, unmodified)

| Key | Dataset | Licence | Used for |
|---|---|---|---|
| ATLAS | BTO/BirdWatch Ireland/SOC atlas distributions 1968–72, 1981–84 (winter), 1988–91, 2007–11 (Gillings et al. 2019), 10 km | CC-BY-NC 4.0 | breeding range change |
| ATLAS-CH | Same release, `distribution_changes.csv` (BTO's own gain/loss/stable per square) | CC-BY-NC 4.0 | authoritative 1970→2010 presence |
| ATLAS-PB | Same release, `percent_benchmark_species_detected.csv` | CC-BY-NC 4.0 | survey coverage per square |
| BBS-D | BBS modelled 1 km densities 2007–09 (Zenodo 10402542) | CC-BY-NC | abundance surface |
| BBS-T | BTO/JNCC/RSPB BBS trends 2025 workbook (published 9 Apr 2026) | OGL v3 | country trends to 2024/25 |
| PA | BSBI Plant Atlas 2020 hectad data, Frescalo trends, status | CC-BY | plant change |
| FC-GRID | Forestry Commission 10 km grid attribute table (country per square) | OGL v3 | country lookup only |
| EBIRD | eBird Observation Dataset on GBIF (datasetKey 4fa7b334-…), GB records | CC-BY 4.0 | spring arrival |
| CET | Met Office Hadley Centre Central England Temperature, monthly | OGL v3 | spring temperature check |

---

## M1. The 10 km grid

**Steps.** Each OS hectad code (e.g. `TQ75`) is converted to the south-west corner easting and
northing in metres with the standard OS letter arithmetic (`load.py`, `hect_en`).
Irish-grid squares are excluded; the site covers Great Britain for atlas layers.

**Check.** Compare our corners with the corners in BTO's own coordinate lookup (converted from
WGS84 to OSGB36 with pyproj). *Latest run: PASS — 2,850 squares, median error 0 m, max 108 m
(projection rounding at the coast).*

**Country of each square.** Taken from FC-GRID's `COUNTRY` attribute, not from a hand-drawn
line. Squares labelled `England/Wales` or `England/Scotland` (62 squares) count half to each.
This replaced an earlier rough rule based on easting/northing.

---

## M2. Breeding range change, 1968–72 to 2008–11

**Decision.** Presence in each period is read from ATLAS-CH (BTO's own change table:
present in 1968–72 = stable or loss; present in 2008–11 = stable or gain), not rebuilt by us.

**Why.** Rebuilding presence from the raw distribution file with all breeding codes matched
BTO's table to within 2% for 68% of species. The mismatches are mostly colonial seabirds and
waterbirds (gulls, terns, auks, Cormorant), for which BTO counts only Probable and Confirmed
breeding. Using BTO's table means our gains and losses are, by construction, theirs.

**Fallback.** BTO withholds 10 km change data for some rare or sensitive species (Red-backed
Shrike, for example, is given only at 50 km). For these 168 species, mostly vagrants, presence
comes from the published 10 km distributions file using all breeding codes.

**Caveat.** Atlas presence is presence-only and depends on effort. The 1968–72 atlas had
different fieldwork rules. ATLAS-PB lets us test this (see M3).

---

## M3. Range centre shift (the arrows in Plate I)

**Steps.** For each species, the centre of its range in each period is the mean easting and
northing of the occupied squares (from M2). Shift = 2008–11 centre minus 1968–72 centre, in km.

**Checks.**
1. *Coverage sensitivity.* Repeat using only squares where at least 80%, then 90%, of
   benchmark species were found in **both** atlases (ATLAS-PB). The shift must keep its sign.
2. *Uncertainty.* Block bootstrap: resample 100 km squares with replacement (300 times), so
   that neighbouring squares, which are not independent, move together. 95% interval.
3. Species with fewer than 20 occupied squares in either period get no arrow
   (Little Egret, Cetti's Warbler, Avocet, Red-backed Shrike): a centre of a handful of squares
   is meaningless. They are shown as arrivals or losses instead.

**Latest run (`centroid_sensitivity.csv`).** Robust northward shifts: Red Kite, Corncrake,
Willow Tit, Nuthatch, Wood Warbler, Dartford Warbler, Tree Sparrow, Goldfinch, and Blue Tit
(+5 km, interval +1 to +12 km: it essentially stays put). Robust southward: Corn Bunting
(−72 km). **Not robust** (interval includes zero): Buzzard, Cuckoo, Nightingale, Turtle Dove,
Hawfinch, Marsh Harrier, Wren, Collared Dove. These are drawn faint, without an arrowhead.

---

## M4. Plants "not refound"

**Steps.** A native species counts as not refound in a hectad if recorded there in 1930–69 and
in none of 1987–99, 2000–09, 2010–19.

**Check.** Recording effort changed a lot between periods. We use the ratio of all species
recorded in the square in 2000–19 to 1930–69 as an effort index and see whether the count
depends on it. *Latest run: it does.* In Kent the mean is 44 natives not refound per square
over all squares, but only 16 in the nine squares recorded most intensively in recent years
(effort ratio ≥ 1.5).

**Status: NOT ROBUST at square level.** The earlier figure "43 natives lost per Kent square"
is withdrawn. Plant change on the site uses the Plant Atlas's own Frescalo trends (M7), which
already correct for effort. Square counts may appear only as faint context, labelled "not
re-recorded".

---

## M5. Bird density per 10 km square, 2007–09

**Steps.** BBS-D gives modelled birds per km² on each 1 km square. Hectad value = mean of its
1 km squares (squares with a 6-character GB grid reference only). Columns are named by matching
the BTO two-letter code to BBS-T (single-letter codes keep their dot, e.g. `B.` = Blackbird).

**Caveat.** It is a model surface for 2007–09, not counts. Coastal squares average fewer 1 km
cells, which is fine for a mean density.

---

## M6. Abundance estimate for 2024 and its centre of gravity

**Steps.**
1. Total birds per country in 2007–09 = sum of M5 densities over that country's squares (M1).
2. Scale each country to 2024 with its BBS trend: factor = (1 + change₁₉₉₅₋₂₀₂₄)^(16/29),
   that is the 29-year change applied at a constant yearly rate over 2008–2024.
3. Abundance-weighted centre = density-weighted mean easting and northing, before and after.

**This is a country-mix shift, not a mapped range shift.** Within each country the pattern is
held at 2007–09; only the balance between England, Scotland and Wales changes. The site labels
it "where the birds now are, by country trend".

**Checks.**
1. *Trend choice.* Alternative factor: long-run rate for 2008–14, then the published 10-year
   change for 2014–24. Direction must agree. *Latest run: agrees for 90% of 42 species.*
2. *Uncertainty.* Monte Carlo (1,000 draws): each country's change drawn on the log scale from
   its published 95% confidence limits. *Latest run:* Cuckoo +101 km north (interval +87 to
   +115), House Martin +69 (+42 to +99), Willow Warbler +41 (+31 to +51) are robust;
   Blue Tit +2 km (−2 to +6) is **not** a shift: it is stable, which is itself the story.
3. *Parsing.* Trend periods are taken from each table's fixed position on the sheet, because two
   published table titles contain typos (Wales Table 18 says "2024 to 2024", Scotland Table 15
   says "2014 to 2024"). An assertion fails the run if any species appears twice in a table.
   Spot-checked against the workbook: UK Cuckoo 1995–2024 = −32.9%, England −69.9%,
   Scotland +67.6%.

---

## M7. Plant trends (Frescalo)

Taken as published by the Plant Atlas (effort-corrected relative frequency, GAM-smoothed). We
take the first and last year of each series and their 5–95% limits. No further modelling.

**Shown as (from v17).** One figure per plant: last-year ÷ first-year relative frequency, written as ×n (when at least doubled) or a percentage, with the words "how often it is found, 1949 → 2019". A change of 0.03 or less in frequency reads "little change", and a fall to under 1% of the first value reads "almost gone" (Darnel, whose fitted 2019 value is just below zero; it is treated as zero). The published 5–95% limits are for the last year only, so no interval for the ratio is given. The earlier 10 × 10 dot grids ("of 100 squares that suit it") were dropped because the phrase did not mean anything to readers. Map squares "recorded in 1930–69, not found since" (M4) are drawn faint because square-level losses are not robust.

---

## E. Spring arrival dates from eBird

**Question.** When does each migrant arrive, region by region and year by year, 2014–2025?

**Inputs.** For eight migrants (Swallow, Swift, Cuckoo, House Martin, Sand Martin, Willow
Warbler, Chiffchaff, Wheatear) and for **all** species together, the number of eBird records per
day, January to June, in four latitude bands: South (49.8–51.5°N, includes Kent), Midlands
(51.5–53°N), North (53–55°N), Scotland (55–61°N). Counted with GBIF facet queries
(`ebird_fetch.py`); every query is cached and the sum of daily counts is checked against GBIF's
total for that query.

**Steps** (`ebird_arrival.py`).
1. Fold 29 February into 28 February, convert to day of year, pool into 5-day pentads.
2. *Effort correction.* Reporting rate = species records ÷ all-species records in the same
   pentad and band. This removes the 50-fold growth in eBird use since 2000. Pentads with fewer
   than 100 all-species records are blanked and filled only across gaps of up to two pentads.
3. Smooth with a centred 3-pentad mean. Subtract the January median (wintering Chiffchaffs).
4. *Settled level* = mean rate over a fixed window after arrival is complete, set in advance
   per species (e.g. Swallow 6 May–4 Jun, Swift 16 May–14 Jun).
5. *Arrival date* = first day the rate reaches 50% of the settled level, interpolated within
   the pentad.
6. *Uncertainty per year.* Poisson bootstrap of all counts, 200 times. 95% interval.
7. *Trend.* Theil–Sen slope (days per decade) with its 95% interval and Kendall's tau.
8. *Wave north.* Median over years of each band's arrival minus the South's.

**Checks / sensitivity variants.** Threshold 25% and 75%; minimum effort 300; settled window
moved 10 days earlier and later; starting in 2010. A trend is robust only if its interval
excludes zero **and** at least 5 of 6 variants agree on its sign.

**Why 2014 onwards.** Before about 2013, UK eBird records behave differently: reporting rates
jump to their peak in a single pentad and then fall, the signature of people logging their
*first* swallow of the year rather than complete lists. From 2014 rates rise smoothly. Using
earlier years produced an apparent "Swifts arriving 6 days per decade later" that is an
artefact of this change, so the earlier years are excluded from the main analysis and kept
only as a sensitivity variant.

**External check.** Arrival should be earlier in warm springs. Correlate each year's national
arrival with mean March–April Central England Temperature (CET).

**Caveats.** eBird on GBIF gives presence records, not checklists, so the effort measure is
records, not hours. Bands are by latitude, not habitat. Twelve years is short for a climate
trend; the year-to-year pattern and the wave north are the main stories.

**Latest run:** see the results section at the end of this file.

### E — results of the latest run (eBird records to 31 Dec 2025, fetched 29 Nov 2026)

5,616 GBIF queries, none missing; every query's daily counts sum to its total. Every
species, band and year from 2014 to 2025 passed the minimum-data rules. The median 95% interval
on a single year's national arrival date is ±0.9 days (±2.1 days in Scotland).

*Sanity check against known phenology* (national median arrival): Chiffchaff 14 March,
Wheatear 21 March, Sand Martin 25 March, Willow Warbler 3 April, Swallow 7 April, House Martin
22 April, Cuckoo 25 April, Swift 2 May. This is the textbook UK order and timing.

*Spring temperature check (CET, March–April mean):*

| Species | Spearman ρ | Days per °C warmer (95% CI) | Reading |
|---|---|---|---|
| Chiffchaff | −0.87 | −4.7 (−9.7 to −2.7) | **robust**: arrives earlier in warm springs |
| Cuckoo | −0.54 | −1.8 (−3.4 to +0.2) | weak, uncertain |
| Swallow | +0.27 | +0.8 (−3.6 to +3.0) | no link |
| Swift | +0.19 | +0.5 (−2.7 to +3.0) | no link |

The short-distance migrant (Chiffchaff, wintering in Iberia and North Africa) tracks British
spring weather; the Sahel-wintering migrants do not. That is the expected pattern, which gives
some confidence the method measures arrival rather than birder behaviour. The cold March of
2018 shows up as the latest Chiffchaff year (26 March, national). One caveat: Chiffchaffs
become far easier to detect once they sing, and song also starts earlier in warm weather, so
part of this link may be detectability.

*Wave north* (median days after the South band): Swift +8 days to Scotland, Cuckoo +6,
Swallow +15, Willow Warbler +15, House Martin +17, Sand Martin +19, Wheatear +22.

*Trends 2014–2025 (robust only):* Chiffchaff in Scotland is 12 days per decade earlier (95% CI
−20 to −3; all variants agree). Swift (+5) and House Martin (+13) in northern England are
later. No national trend is robust over these 12 years. That is reported as "no clear trend
yet", not as "no change".

## Withdrawn or downgraded figures

* "43 native plants lost per Kent square": effort-biased (M4). Withdrawn.
* Buzzard, Cuckoo, Turtle Dove range-centre arrows from the atlas: not robust (M3). Shown faint.
* "Swifts arriving later since 2000": artefact of early eBird recording habits (E). Withdrawn.
* Country split by a hand-drawn easting/northing rule: replaced by FC-GRID (M1).

---

## D. Birds per 10 km square (stipple map and tally)

*December 2026: this map and tally are no longer on the site. AR took their place, and says why. The figures are still used, one bird at a time, in "a year of one bird" (FL) and on the bird pages (SP).*

**Input.** BBS-D: modelled individuals per 1 km square, 2007–09, 49 species. Per the dataset
metadata the units are *individuals* (not pairs), detection-corrected, and may be summed over
regions.

**Steps.** Value per 10 km square = mean of its 1 km cells, i.e. individuals per km² (M5).
Map: an average square gets 4 dots; dot count scales with density and is capped at 30 so dense
squares stay legible. Tally: one stroke per 1, 2, 5, 10 or 20 birds per km², whichever lets
the most numerous species fit; "×" = this square divided by the GB average square.
The line under the tally ("Blue Tit in England: −8% since 2007–09") is the M8 scaling factor for the
square's country (FC-GRID), shown as a percentage. (Before v16 this paragraph said it was the BBS
2014–2024 change; the page has used the M8 factor since v8.)

**Caveats.** These are model predictions from land cover and location, not counts. The
metadata warns against using them to infer bird–habitat links (that would be circular), so the
site never does. The numbers describe 2007–09; the trend line is the only "since then".

## WI. Summer birds that stay the winter

**Input.** ATLAS-CH, interval 1980–2010, winter, 10 km, Britain.

**Steps.** Winter presence 1981–84 = stable or loss; 2007–11 = stable or gain (BTO's own table).

**Check.** Repeat using only squares where at least 80% of benchmark species were found in both
winter atlases (ATLAS-PB). *Latest run (`winter_check.csv`):* Blackcap 857 → 1,351 squares
(×1.58; ×1.55 on well-covered squares), Chiffchaff ×1.85 (×1.84), Firecrest ×2.12 (×2.10),
Stonechat ×2.51 (×2.46). Control: Robin, a resident found almost everywhere, ×1.05 (×1.01).
So the increases are not an artefact of better winter coverage. **Robust.**

## F. Flower clock

**Input.** Plant Atlas 2020 weekly "apparency" curves (Britain and Ireland, 2000–19), which
combine how detectable a plant is with how much recording was going on.

**Steps.**
1. Effort correction: each species' weekly value ÷ the sum over all 3,470 taxa that week (the
   all-plant recording intensity). Same logic as the eBird reporting rate.
2. 3-week centred smoothing, scale to the species' own maximum.
3. Petal: subtract the species' minimum, drop the lowest 30% (its year-round background), so
   the petal shows its season only.

**Check.** The peak week should fall within the flowering months given in the Plant Atlas
phenology table. *Latest run: 22 of 22 do.* Foxglove and Ivy were removed beforehand because
their apparency peaks in winter (rosettes, evergreen leaves), i.e. they are noticed, not in
flower, at the peak.

**Tested and not used: spring flowering moving north.** With the by-latitude apparency we
estimated each plant's onset per degree of latitude. Only a handful of spring plants give a
clear answer (Lesser Celandine +3.5, Primrose +4.3, Marsh-marigold +3.8 days per degree north;
95% intervals above zero). For most species the interval includes zero, so this is not shown
yet (`plant_lat.py`, `plant_wave.csv`).

## T. Spring temperature since 1659

**Input.** CET monthly means. Value per year = mean of March and April. Colour = difference
from the 1659–1900 mean in standard deviations (blue below, red above, saturating at 2.2 SD).

**Caveat.** Before 1722 the monthly values are given to whole degrees (Manley's
reconstruction), so early stripes are coarser. *Latest run:* March–April averaged 6.4 °C in
1659–1900 and 8.3 °C in 2014–25; 7 of the 30 warmest springs since 1659 fell in 2014–25.

## Y. When each bird is here (year rings), departures and Waxwing winters

**Input.** EBIRD daily counts for 13 species plus all species, every month, 2013–2025, summed
over the four latitude bands (`ebird_fetch.py ... full`: 11,544 queries, none missing; daily
sums match each query's total).

**Steps.** Reporting rate = species records ÷ all records, per week. Typical year = median of
2014–2025 for each week, smoothed over 3 weeks (wrapping round New Year), scaled to the
species' own maximum. Ring thickness = that value; weeks below 8% are left blank.

**Check.** Each year's curve should match the typical curve's shape. Median Spearman
correlation between single years and the typical year: 0.94–0.98 for every species except
Waxwing (0.77), which really does vary from year to year. **Robust.**

**Departures** (`ebird_departure.csv`, not drawn yet): last week the rate is still at least half
its settled summer level. Typical: Cuckoo week 25 (late June), Swift week 32 (early August),
Willow Warbler 36, Sand Martin 37, House Martin 38–39, Swallow 39 (late September),
Wheatear 42. Caveat: for the Cuckoo this marks when it falls silent and stops being reported,
which is earlier than when it leaves.

**Waxwing winters.** November–March reporting rate per winter ÷ the median winter
2013/14–2024/25. Invasion winters stand out: 2016/17 (×7.6) and 2023/24 (×6.3). Both match
widely reported Waxwing invasions, which is an independent check. Redwing and Fieldfare stay
within ×0.7–1.4, as expected for regular winter visitors.

## S. Sketchbook: sound, song drawings, body shape and night migration

These feed the nine prototypes only. Nothing here is yet used on the main site.

**Recordings (scripts/fetch_audio_inat.py, scripts/audio_species.py).** One clip per species from iNaturalist: research-grade observations with a sound and an open licence (CC0, CC-BY, CC-BY-NC, CC-BY-SA, CC-BY-NC-SA), most-voted first, UK observations first and European ones only if no UK clip exists. The observation's taxon must start with the requested Latin name (so subspecies pass, other species do not). iNaturalist follows current taxonomy, so Wren is searched as *Nannus troglodytes*. Processing with ffmpeg: 250 Hz high-pass (wind and traffic rumble), leading silence removed, loudness normalised to −20 LUFS so species are comparable, cut to 12.5 s with a 1.5 s fade, mono 22.05 kHz, 64 kbit/s MP3. Licence, recordist attribution and observation link for every clip are in credits.json and listed on the page. Clips under 4 s are skipped. One clip is one bird on one day: it shows what the species sounds like, not regional dialects.

**Song drawings (scripts/spectro.py).** 512-sample Hann windows, hop 256, power summed into 40 log-spaced bands from 300 Hz to 10 kHz, averaged in ~46 ms columns. Shown on a 30 dB scale below each clip's 99.5th-percentile level and quantised to 0–9; only levels 6–9 are inked, so faint background is dropped. A per-clip "pitch" estimate (the band that rises most above its own background in the loudest quarter of columns) was tested to set note height in the spring score. It is not robust: it gave about 5 kHz for Woodpigeon and about 550 Hz for Willow Warbler, both wrong, because single field recordings carry other birds and noise. It is not used; the score places each species on its own line instead.

**Chorus loudness (sketch 1).** Species present as breeders in the square in the chosen atlas (M2 table). Each voice's volume is 0.15 + √(density per km²)/10, capped at 1, from the BBS 2007–09 modelled density (section D); species with no density estimate get a fixed quiet 0.18. The 14 loudest are played. This is a listening aid, not a measured soundscape: real song output also depends on time of day, season and how loud each species is.

**Lost voices (sketch 8).** Species with a 1968–72 breeding record (bit 1) and none in 2008–11 (bit 2) in that square, from the same table as M2. The count beside the square includes all such species; only those with a recording are played.

**Body shape (scripts/avonet.py, sketch 4).** AVONET BirdLife-taxonomy sheet: wing, tail, tarsus, beak length and depth, hand-wing index, mass. Outlines are scaled to equal wing length. Wing tip pointedness and the flight phrase come from the hand-wing index (>60 aerial, 45–60 long-distance, 32–45 general, 22–32 short dashes, <22 whirring). Coin weight uses 8.75 g per £1 coin. Stonechat uses BirdLife's lumped *Saxicola torquatus* measurements. The migration field in AVONET is species-wide, not UK-specific, so it is not shown.

**Moving flock (sketch 5).** Starting positions are drawn at random in proportion to the BBS density per square. The movement styles are drawn from field descriptions and are illustrative, not measured.

**Night migration (scripts/radar.py, sketch 9).** ENRAM/Aloft vertical profiles (CC0) for Jabbeke, Belgium (bejab), 2025. Bins 200–4000 m only; a bin counts as birds only when there is no data gap and sd_vvp is at or above its threshold (lower values are rain or insects). Migration traffic per bin = density × ground speed × 3.6 × 0.2 km. Night = sun more than 6° below the horizon; each night is labelled with the evening it starts. Birds per km of front per night = migration traffic integrated over time (step capped at 30 min). Nights with fewer than 20 profiles are dropped. Heading = direction of the density-weighted mean (u, v). Abbeville (frabb) returned no bird signal for 2025 and is not used. One radar and one year: the shape (a few huge nights, south-west in autumn) is the story, not exact numbers.

## C. The dawn chorus of a square (main site)

*December 2026: replaced by the chorus in AR.*

Same inputs as sketch 1 (section S). For the chosen square and atlas period, every species with a breeding record (M2 table) and a recording is a voice. Volume = 0.15 + √(BBS 2007–09 density per km²)/10, capped at 1; species with no density model get 0.18. Up to 14 voices play: all species that bred in only one of the two periods (up to 8, coloured green for "only 2008–11" and red for "only 1968–72"), then the loudest of the rest. The density is from 2007–09 in both periods, because there are no counts for 1968–72, so the "1968–72" chorus has today's loudness balance and differs only in who is singing. Each voice repeats a 6–11 s stretch of its clip with random gaps; this is a listening aid, not a recorded soundscape.

## FL. A year of one bird over Britain (main site)

**Where.** 900 marks per species, placed at random in proportion to the BBS 2007–09 density per 10 km square (D). The marks show relative numbers within one species only. Summing the model to a national total was tested and rejected: it gives about 21 million Willow Warblers, several times published UK population estimates, so no "birds per mark" figure is shown.

**When.** Summer visitors: each mark arrives on the median 2014–2025 eBird arrival day (E) for its square's latitude band, ± up to 5 days of random spread, and leaves in the national typical departure week (Y) ± up to 7 days. Before arrival and after departure a mark is drawn as a pale dot at its summer position. Arrival and departure flights run from and to the south coast over 6 days and are illustrative. Residents are shown all year. Seasonal moves of resident species (for example Starling or Woodpigeon influxes in winter) are not modelled.

**How they move.** From AVONET (S), not invented per species: speed rises with hand-wing index (0.15 + 2.5 × (HWI/72)² map squares per second); "Aerial" species fly all the time, "Insessorial" species sit and make short flits, "Terrestrial" and "Generalist" species walk slowly with occasional flights; mark size ∝ ∛mass. The mapping from traits to motion is a design choice and is illustrative, not a measured flight speed or behaviour.

## G. Biggest gains and losses (main site opener, from v6)

Counts are 10 km squares in Britain (the site grid, M1) with breeding presence in each atlas, read from the same table as M2. Only species with at least 100 squares in either atlas are ranked, so rare breeders and vagrants with a handful of squares cannot top the list. Ranking uses log((2008–11 + 10) / (1968–72 + 10)): a ratio, so a common bird and a scarce one are compared fairly, with +10 so that species going from 0 or a few squares are not ranked by division by tiny numbers. The cards show the raw counts; the headline figure is the percentage change, or "×n" when a species at least doubled, or "new" when it had no squares in 1968–72. Introduced and mostly feral species (Greylag Goose, Mandarin Duck, Egyptian Goose and others; list in the page code) are ranked separately. Caveat: the 1968–72 atlas had less fieldwork in some regions (M2, M3), so small gains may partly reflect better coverage; every species in these two lists lost about half its squares or more, or more than doubled them.

The range-centre arrows (M3) are no longer shown on the site. Many arrows were within their margin of error, so the map overstated what they show.

## P. Find your square by postcode or town

*(Removed in December 2026, with the town box on "One bird's year in Britain". The list of towns is still where the birds around you, AR, gets its town names.)*

GeoNames GB postcodes and places (CC-BY 4.0), downloaded 29 Nov 2026 (scripts/geo.py). Each postcode sector (for example ME14 5) is placed at the mean position of its postcodes; each district (ME14) at the postcode-weighted mean of its sectors; towns are GeoNames populated places with a population of at least 1,000, or county and district seats. Positions are converted to British National Grid (pyproj, EPSG:27700) and assigned to the 10 km square containing them. A full postcode is looked up by its sector. If the square has no bird-number model (mostly coastal slivers), the nearest square with one within 20 km is used. Northern Ireland, the Isle of Man and the Channel Islands are not on the British grid and are reported as not covered. A sector centroid can sit in a neighbouring square to a particular address near a square edge.

## A2. Choosing the cleanest recording (from v6)

Replaces the "most-voted clip" rule in S. For each species, up to 8 candidates (most-voted research-grade iNaturalist observations with an open licence; UK first, topped up from Europe only if fewer than 4 UK clips). Each is processed exactly as in S, then scored (scripts/audio_snr.py): energy between 300 Hz and 10 kHz in 46 ms frames; score = 95th-percentile frame level minus 20th-percentile level, in dB. The quiet frames measure steady background (wind, traffic, hum) and the loud frames the song, so a higher score means the bird stands out more. The highest-scoring candidate is kept (or the earlier most-voted clip, where that scored higher: 5 species); its score and the number of candidates are in credits.json. The score only compares clips of the same species: birds that sing without pause (Skylark, Nightjar) score low however clean the clip is. It cannot detect other birds singing in the background.

## A4. Recordings replaced after a phone was heard (v17)

A reader heard a phone sound in the dawn chorus. The loudness score in A2 rewards anything that stands out, so it had picked a Wren clip with a phone melody 3–5 s in, and a Curlew clip with a chime at the same point.

1. *Check for level notes* (`scripts/audio_tones.py`). Counts the different pitches between 300 Hz and 1.5 kHz held level (within 0.3%) for at least 0.14 s and 22 dB above the rest of the band. Of the 59 clips only Wren (9) and Curlew (7) reached the flag of 6; every other clip had 0 or 1.
2. *Spectrograms of all 59 clips were looked at.* Nine more were replaced: Redstart, Redwing, Spotted Flycatcher and Blackbird (patterns that look like people talking), and Fieldfare, Great Tit, Collared Dove, Turtle Dove and Stonechat (mostly wind).
3. *Replacements* (`scripts/fetch_audio_picked.py`): 14 candidates per species (UK and European), chosen by the spectrogram for clear song or calls and no speech or tones. Four are from the UK and seven from elsewhere in Europe. Each has a low and high cut suited to that bird, then the A2 loudness and length rules. All pass the check in 1. Their song drawings (SP) were remade.

**Limit.** Nobody has checked the clips by ear: the choice was made from pictures of the sound, which cannot rule out another bird singing or faint speech.

## V7. Species cards, flock hero and layout changes (v7)

- **Bird card** (tap a ring). Every figure is read from files already described above, nothing new is modelled. "Here" = months whose mean weekly value in the typical-year curve (Y, scaled so the peak week = 1) is at least 0.5. "Busiest" = the peak week of the typical-year curve, shown as the Monday of that week. "Arrives" = median across 2014–2025 of the GB arrival day (E: the day the reporting rate reaches half its settled level, i.e. the main arrival, not the first bird). "Leaves" = departure week (Y). "Biggest winter" (irruptive species only) = the winter with the highest ratio to that species' 2014–2025 median, as in Y. "Breeding squares" = 10 km squares with breeding evidence in the 1968–72 and 2008–11 atlases (section B). "Birds per km²" = the mean BBS 2007–09 density over squares where it is modelled (section D). "Weighs, wing" = AVONET mass and wing length. "Since 2014" = the UK Breeding Bird Survey 10-year population trend (bbs_trends_2025.csv, section D), shown only where BTO publish one.
- **Flower card** (tap a petal or name). "Flowers" = the flowering months already used in the flower clock (F). "Most often found" = peak week. "Squares recorded" = BSBI 10 km squares before 2000 and 2000–19 (M). The dot grid is the Frescalo frequency (ptrend.json, M7) in 1949 and 2019.
- **Flock as the opening section.** Same data and motion rules as FL. Trails are drawn by fading the previous frame (alpha .16 for aerial species, .35 for others); trails are decoration, not data. Sound volume follows the share of the year's peak presence for migrants and is constant for residents; it is a cue, not a measurement.
- **Temperature stripes** now sit inside "Spring arrivals" as context for the twelve springs charted; data and method unchanged (T).
- **"The wave north" removed** because it repeated FL.
- **Arrival years.** eBird 2014–2025; earlier eBird years are biased towards first sightings (A). 2026 comes from Birda, calibrated against eBird (A3), until eBird 2026 reaches GBIF.
- **Illustrations.** Only public-domain plates, now from Internet Archive scans (I2); two older images came from Wikimedia Commons. Where no plate is available the card shows no picture rather than a photo. Sources are listed in `ill/_sources.json`.

## A3. 2026 spring arrivals from Birda (v8)

**Why.** eBird has not yet passed 2026 records to GBIF. Birda (GBIF dataset 6ff8b3b0-ef0f-4f79-a310-5a5615c6aa0b, CC-BY-NC 4.0; about 1 million UK records a year since 2023) has.
**Steps.** `birda_fetch.py` (= `ebird_fetch.py` with DS and YEARS set) pulls daily counts per species, latitude band and month for Jan–Jun 2022–2026, plus all Birda records as the effort baseline. `birda_arrival.py` applies exactly the arrival rule of section A (half the settled level of the effort-corrected reporting rate). `birda_2026.py` then calibrates: offset = mean(Birda − eBird) over 2023–2025 for each species, and the 2026 value shown = Birda 2026 − offset (interval shifted the same way).
**Checks (latest run).** Over 2022–2025 Birda and eBird arrival days correlate at r = 0.99 (median absolute difference 1.9 days); year-to-year anomalies correlate at r = 0.84. A species is added only if the SD of its 2023–25 offset is ≤ 3 days: House Martin (3.4) is left out. Only the GB line is extended; band-level (S/M/N/SC) 2026 values are not shown. The 2026 row is drawn with open dots and an asterisk.
**Result.** Chiffchaff 2026 ≈ 4 March, the earliest of 2014–2026. CET March–April 2026 = 9.3 °C (HadCET).

## F2. Was 2026 an early or late year for flowers? (v8)

**Input.** Daily counts 2015–2026 (Jan–Oct) for each flower-clock plant from iNaturalist research-grade observations and iRecord verified vascular plants (GBIF; CC-BY-NC / CC-BY), plus all vascular-plant records from the same two datasets as the effort baseline (`plant_now_fetch.py`).
**Steps** (`plant_now.py`). Reporting rate per 5-day pentad = plant records / all plant records (pentads with fewer than 200 records overall are skipped and interpolated), 3-pentad running mean. A year's "centre" = the day by which half of that year's summed rate has accrued. Usual = median centre over 2015–2025. Difference = 2026 centre − usual, with a 95% interval from a Poisson bootstrap (300 draws) of the 2026 counts. A plant is shown only if it had ≥ 40 records that year, ≥ 8 usable years, and a stable timing (10–90% range of its 2015–25 centres within 30 days: Heather, Himalayan Balsam and Bee Orchid fail). The card says "earlier/later" only when the interval excludes zero and the shift is ≥ 2 days.
**Year strip** (`plant_years.py`). For each of the 14 kept plants, centre minus its own 2015–2026 median; the year's dot = median over plants.
**Check.** Year values against Feb–May CET: r = −0.77, about 3.4 days earlier per °C, which matches the known response of UK spring flowering. 2020 and 2026 (warm springs) are the earliest; 2015–16 (cool) the latest.
**Caveat.** Casual records measure when people photograph or log a plant, which tracks flowering for showy plants but is not a formal phenology survey.

## M8. Birds per square "about 2024" (v8)

Each species' 2007–09 density (M5) is multiplied, per country, by (1 + change 1995–2024)^(6/29) × (1 + change 2014–2024) from BBS-T: the long-run yearly rate for 2008–14, then the published 10-year change (the "alternative factor" of M6, chosen because it uses the most recent published change directly). Country falls back to the UK trend where the country has none. The range shown uses the same formula on the 95% limits. Pattern within each country stays as in 2007–09. Default view is "about 2024"; the toggle shows 2007–09.

## G2. Recent numbers on the gains and losses cards (v8)

Each card adds the UK BBS change 2014–2024 (BBS-T). "Not clear" = the 95% interval includes zero. Species not in the BBS tables say "too scarce for the yearly count". Atlas square counts are unchanged; no newer national atlas exists.

## R1. Squares with recent records (v8)

`recent_squares.py` pages through GBIF occurrences (GB, coordinates present, uncertainty ≤ 5 km or not given) and assigns each to its OSGB 10 km square (pyproj EPSG:27700). Winter birds: December–February, winters 2020/21–2025/26, eBird + Birda + iNaturalist + Observation.org; a square is marked with at least two records. Plants: 2020–2026, iNaturalist research grade + iRecord verified; a square is marked with at least one record. These are casual records, not a survey, so they are drawn as black dots on top of the atlas colours and labelled separately; missing dots do not mean absence.

## I2. Plates from Internet Archive scans (v8)

Wikimedia Commons refused almost all requests from this machine (HTTP 429), so plates come from Internet Archive scans of the same public-domain books, via iiif.archive.org. Thomé, Flora von Deutschland, Österreich und der Schweiz (1885, items profdrthomsflo01–04thom). Page OCR (`ia_text.py`) finds the footnote "Tafel N. <Latin name>"; plate pages within five pages are put on contact sheets (`ia_cands.py`, `ia_sheet.py`) and the right plate is picked by eye, checking the printed caption. Rejected: the nearest plate for Devil's-bit Scabious (it shows Knautia). Darnel shares its plate with Lyme-grass (plate 44). A second pass (`ia_targets2.json`, `thome_get.py`) added Pyramidal Orchid, Beech, Ash, Common Juniper, Fly Orchid and Man Orchid (one shared plate), Pedunculate Oak, Yew, Garden Lady's-mantle (plate of Alchemilla vulgaris in the broad sense) and Norway Maple. Rejected after checking by eye: Wild Service-tree and Red Valerian (only neighbouring species found). Not found: Common Poppy, Primrose, Bluebell, Lesser Celandine, Fox-and-cubs. A third pass (v10) used Sowerby, English Botany, 3rd edition (ed. Syme, 1863–86, items englishbotanyorc01sow–12sow): plate captions read e.g. "E. B. 410. Marrubium vulgare. White Horehound", found by OCR and checked by eye (`sow_get.py`). Added: White Horehound, Danish Scurvygrass, Three-cornered Garlic, Bluebell, Primrose, Lesser Celandine and Common Poppy. Not in Sowerby or Thomé: Spanish & Hybrid Bluebells, Himalayan Balsam (Sowerby has only the other three balsams) and New Zealand Pigmyweed (first found wild in 1956). At Matthew's request these three were taken out of the "Wild plants" cards and replaced with three plants that have plates, a Plant Atlas trend and the same story of spreading: Norway Maple (introduced; 6 → 42 of 100 suitable squares, 1949 → 2019), Pyramidal Orchid (native; 25 → 44) and Yew (native; 33 → 47). Their maps and trends are unchanged in the data files; only the selection changed. Plants with no plate keep no picture. Birds: Naumann, Naturgeschichte der Vögel Mitteleuropas (new edition, ed. Hennicke, 1897–1905, items Naumann1Naum–Naumann4Naum, plates mostly by Keulemans and Kleinschmidt). Each plate's printed caption is OCR'd and matched on the Latin or German name (`naum_find.py`), then every candidate is checked by eye on contact sheets (`naum_sheet.py`); egg plates are rejected. Many plates show several species together (e.g. Chaffinch, Brambling and Goldfinch), so the card shows the whole plate, cropped to remove the margins and printed caption (`naum_get.py`). Old names used for matching include Phylloscopus rufus (Chiffchaff), Pratincola rubicola (Stonechat), Anorthura troglodytes (Wren), Parus dresseri (Marsh Tit) and Parus salicarius (Willow Tit). The Swallow plate and the House Martin and Nightjar plate are printed sideways and are turned upright. Where a plate shows several of the site's birds, each bird's image is cut to the part of the plate that shows it, checked by eye (Song Thrush and Fieldfare; Brambling, Chaffinch and Goldfinch; Whinchat and Stonechat; House and Tree Sparrow; House Martin and Nightjar). Not found in volumes 1–4: Cuckoo (eggs only), Skylark, Meadow and Tree Pipit, Redstart, and the non-passerines in volumes 5–12, which could not be fetched. Birds still without a plate after Naumann (v11) come from Lilford, Coloured Figures of the Birds of the British Islands (1885–97, plates by Thorburn, Keulemans and others; items colouredfigureso01lilf–07lilf). Each Lilford plate carries the English name in its printed caption; the OCR of short pages is searched for it, also read backwards because sideways captions come out reversed (`lilf_find.py`), and where the caption OCR failed the plate is found next to the species' text heading (`lilf_sheet.py`). Every pick was checked by eye against its caption; one wrong first match (Little Crake instead of Corncrake) was caught this way. Pictures are cropped to the printed area (`lilf_get.py`), and 12 plates printed sideways are turned upright. Black Swan comes from Gould, The Birds of Australia vol. 7 (1848), also turned upright. The last introduced birds (`last_get.py`, crops picked by eye): Mandarin from Gould, The Birds of Asia vol. 7; Egyptian Goose from Naumann vol. 9 (plate 28); Collared Dove from Dresser, A History of the Birds of Europe vol. 7, figure 2 of the plate labelled Turtur risorius, the name then used for this dove; Ruddy Duck from Audubon, The Birds of America (octavo edition) vol. 7; Indian Peafowl from Beebe, A Monograph of the Pheasants vol. 4 (1922), plate LXXXVI. All 59 named birds and every bird card now have a plate. Sources per image: `ill/_sources.json`.

## Y1. Your square, today's line and the postcard (v13)

No new data. These reuse figures already described above, for one 10 km square.

- **Your square.** *(Removed in December 2026, along with every ring and line about it.)* A postcode or town is matched to a square with the same lookup as "Find your square" (GeoNames, section on places), then moved to the nearest square with a bird-number model if needed (within 20 km). It is kept only in the reader's browser (localStorage). Each card then says whether the bird bred or the plant was recorded in that square, using the atlas masks (sections on atlases). The arrival day for the square is the median of 2014–2025 arrival days for the square's latitude band (section on arrivals), not a day measured in the square itself.
- **Today's line (the Robin).** "Here" lists species whose typical weekly share this week is above 0.55 of their own peak (bird year rings). "Left N weeks ago" uses the typical departure week; it is only shown within 20 weeks. "Due in about N weeks" is the next typical GB arrival date among the eight arrival species.
- **Postcard.** *(December 2026: the postcard is now a picture of what AR shows.)* Birds per km² about 2024 are the same values as the tally (M8). "Bred here in 1968–72, gone by 2008–11" and "New since then" list every species in the atlas data with that pattern in the square, including introduced and escaped birds, which is why a few odd names such as Harris's Hawk appear.
- **Ink that draws itself.** Drawing order only; nothing about the figures changes.

## K1. Comebacks (v14)

**Question.** Where have six animals that were lost from Britain, or nearly lost, been seen in each decade since 1990, and where were they released?

**Species.** Red Kite, White-tailed Eagle, Common Crane, White Stork, Eurasian Beaver and Pine Marten (GBIF backbone keys 5229168, 2480449, 2474950, 2481912, 4409131, 5218878).

**Records.** GBIF occurrence density map tiles (`api.gbif.org/v2/map/occurrence/density`, zoom 6, EPSG:3857, 512-pixel tiles), `country=GB`, one request per tile per decade: 1990–99, 2000–09, 2010–19 and 2020–26. These tiles cover all GBIF datasets and record types (NBN Atlas partners, iRecord, iNaturalist, eBird, Birda, Observation.org and others). At zoom 6 a pixel is about 0.4 km across at British latitudes. Each pixel's centre is converted to OSGB (EPSG:27700) and placed in the site's 10 km square. A square counts for a decade if it holds one or more records. Script: `scripts/comebacks.py`; packed for the site by `scripts/comebacks_export.py`.

**What the map shows.** Each square is coloured by the first decade it has a record. "268 → 2,081" is the number of squares with a record in the 1990s and in 2020–26. The bars show the squares per decade.

**Checks and limits.**
- **Effort.** Recording has grown hugely: GBIF bird records in Britain rose from about 4 million (1990s) to 21 million (2010s). The number of 10 km squares with any bird record barely changed (2,739 in the 1990s, 2,804 in the 2010s), and the same holds for mammals (2,720 in the 1990s). So new squares are not explained by new places being visited. Busier squares are more likely to catch a passing animal, though, so growth in the most recent decade is partly more watching.
- **Passing birds.** One record is enough, so the maps include birds flying through. White Storks in particular were seen as wanderers, many probably from the continent or from captivity, long before the Sussex releases. Read the maps as where each animal has been seen, not where it breeds.
- **Sensitive species.** Some providers blur or withhold exact places for rare breeders (cranes and eagles especially), so their maps can show fewer squares than the animals use.
- **Places.** A pixel centre can fall in the next square when a record is within about 0.2 km of a square edge.

**Release sites.** These were entered by hand from the projects' own accounts, with approximate places (sites shown as a region where the project keeps them private):
- Red Kite: Natural England (2020) for the Chilterns (1990–94), Northamptonshire (1995), Yorkshire (1999), the Derwent valley (2004) and Grizedale (2010). The Scottish Raptor Study Group gives the Black Isle (1989–94), near Doune (1996–2001), Laurieston (2001–05) and Aberdeen (2007–09).
- White-tailed Eagle: Roy Dennis Wildlife Foundation for Rum (1975–85), the east of Scotland (2007–12) and the Isle of Wight (2019 onwards). The 1993–98 Scottish phase is not marked because the source names no site.
- Crane: the Norfolk Broads (1979) were a natural return, shown as ○. The Great Crane Project released birds on the Somerset Levels (2010–14).
- White Stork: the White Stork Project, with releases at Knepp (2019 onwards) and Wadhurst Park (first birds 2018).
- Beaver: Knapdale (2009–14, the Scottish Beaver Trial). The River Tay and River Otter populations are of unknown origin and shown as ○. The 2025 licence for wild release in England is not marked, because no release site is confirmed in the source.
- Pine Marten: Devil's Bridge, mid Wales (2015–18, Vincent Wildlife Trust); the Forest of Dean (2019, Forestry England); Dartmoor (2024, Two Moors Pine Marten Project).

**Plates.** Lilford, *Coloured Figures of the Birds of the British Islands* (1885–97), for eagle, crane and stork; Thorburn, *British Mammals* (1920–21; Thorburn died in 1935), for Pine Marten; Schreber, *Die Säugthiere* (plates from 1774), for Beaver. All are from Internet Archive scans and listed in `site/ill/_sources.json`. Script: `scripts/ill_comebacks.py`.

## K2. Beavers on the River Tay (v19)

**Question.** How have beavers spread along the rivers around the Tay?

**Signs.** Three NatureScot surveys on GBIF (all CC-BY 4.0): 2012 (dataset 04e0550a…, 1,590 records), 2017–18 (4f03bd51…, 23,103) and 2020–21 (8afcdd21…, 10,862). Read as point tiles, one dataset at a time (`scripts/tay_fetch.py`). The published positions are rounded to 0.01° and stand for 1 km squares (stated uncertainty 707 m), so each distinct position is one dot. Rounding can merge two neighbouring squares, so no count of squares is given on the page. `scripts/tay_pack.py` makes `site/tay.json`.

**Colour.** The first survey with signs at that position: 180 in 2012, 263 more in 2017–18, 251 more in 2020–21. Dots stay on after that even if a later survey found nothing.

**Territories.** 39 (2012), 114 (2017–18) and 251 (2020–21) are from NatureScot Research Report 1274. The 2024–26 figure, 349 confirmed and up to 405, is from [NatureScot, November 2026](https://www.nature.scot/new-survey-shows-tay-and-forth-beaver-population-expanding). It covers Tayside and Forth, so its bar is dashed. Its records were not on GBIF on 23 December 2026. No number of animals is shown: NatureScot's estimates (433, then 954, range 602–1,381) rest on an assumed family size.

**Limits.** The surveys differ in effort and method: 2012 was a rapid survey, 2017–18 used continuous GPS lines, 2020–21 point records and over 1,760 km of bank. Part of the spread is better coverage. The numbers of signs are not compared for this reason.

**Rivers, lochs and sea.** Overture Maps base/water, release 2026-12-16.0, which is OpenStreetMap data (ODbL, © OpenStreetMap contributors), simplified to about 100 m. Small streams are left out, so some dots sit on water that is not drawn.

---

## SP. One page for each bird (v15)

Tap "about this bird →" beside any bird picker, or in a year-ring card, and a one-screen page opens. It can also be opened with a link such as `#bird=turtle-dove`. Everything on it is read from files described above, except the long-run trend and the song drawing, which are new (`scripts/species_page.py`).

**Where it bred.** The same 10 km breeding map as M2: brown = bred in both 1968–72 and 2008–11, green = only 2008–11, red = only 1968–72.

**How many breed in the UK (rows of little birds).** Sources: Defra *Wild bird populations in the UK and England, 1970 to 2025* (Accredited Official Statistics, OGL v3; worksheet 3, UK, "Long term" row: percentage change from the species' start year to 2024, from BTO/JNCC/RSPB/WWT smoothed indices) and the BBS 2025 trend tables already used in G2 (UK change 1995–2024 and 2014–2024). Each source gives a change *to 2024*, so each year's level is written relative to 2024: level(year) = 1 ÷ (1 + change(year→2024)). The year with the highest level is drawn as 20 birds and the others in proportion; a part-inked bird is a fraction. The 1995 row is drawn only when the long-term series starts before 1993, so the same years are not shown twice. Start years differ by species (1970 for most, 1975, 1989 or 1994 for some), and the page shows the start year. Example: Turtle Dove −99.3% 1970–2024 → 20 birds in 1970, 0.14 of a bird in 2024; Chiffchaff +219% → 6 birds in 1970, 20 in 2024.
*Checks and caveats.* Only the "All species" rows of worksheet 3 are used: the same table also lists winter counts (Wetland Bird Survey) under "Wintering waterbirds", which are different birds (Lapwing: −72% as a breeder since 1970, +80% in winter since 1975), and an earlier draft of this page picked those up by mistake. The Defra long-term index for land birds joins the Common Birds Census (to 1994) with the BBS, while the 1995 and 2014 rows come from the BBS alone, so the rows are close but not one series. Of the 38 birds that have both a long-term change and a BBS 1995–2024 change, 27 have a clear change in both; 25 of those point the same way. The other two are real turns, not errors: Song Thrush fell until the mid-1990s and has risen since, and Collared Dove spread until the 1990s and has fallen since, and the rows show that. Only point estimates are drawn; the confidence intervals are in the source tables. Ten birds on the site (Redwing, Waxwing, Fieldfare, Brambling, Grasshopper Warbler, Hawfinch, Wryneck, Little Ringed Plover, Nightjar and Wheatear, whose long-term series is upland-only) have no long-term UK breeding series; their page says so instead of drawing rows, unless the BBS has a 1995 or 2014 change for them. The 2024 row is green if it is more than 25% above the first row and red if more than 20% below (a quarter up or a fifth down is the same ratio).

**Its song, drawn.** From the same recording the page plays (A2/S). First 10 s, 512-sample Hann windows with hop 256 at 22.05 kHz, power in 24 log-spaced bands from 1 to 10 kHz (250 Hz to 4 kHz for Woodpigeon, Collared Dove, Turtle Dove, Cuckoo and Rook, which sing lower), loudest frame kept in each ~70 ms column so short notes survive. Ink weight = how far a band rises above its own quiet level (15th percentile over the clip): nothing below 8 dB, then four weights at 8, 12, 16 and 20 dB, ignoring anything more than 40 dB below the clip's loudest moment. Lit columns in the first or last ~0.2 s that cover most bands are dropped (clip start and end clicks).
*Why this way.* Version one of this (the sketchbook recipe in S, 300 Hz–10 kHz, absolute levels) drew most clips mainly in the lowest bands, because wind, traffic and handling noise below 1 kHz are louder than song in field recordings: Great Tit and Skylark came out as low hums. Moving the floor to 1 kHz and measuring rise above each band's quiet level put each bird's ink where its song is known to sit (for example Blue Tit and Chaffinch about 3–6 kHz, Goldfinch and Swallow higher and wide, the doves and Cuckoo below 1 kHz). It is a drawing of one recording, not a measurement of the species' song: one clip can include other birds or noise.

**Weight.** AVONET mass ÷ 8.75 g (a £1 coin), rounded, drawn in stacks of ten (as in S).

**When it is here.** The typical-year weekly reporting rate (Y), drawn for the 13 species that have it; weeks below 8% are blank.

**Your square** *(removed in December 2026)*: breeding in the two atlases (M2), birds per km² about 2024 (M8) and typical arrival in that latitude band (E).

## AU. What kind of number each figure is (number audit, v16)

Every number on the page was traced to its data file and to the section above that makes it. The table says what kind of number it is, so the page can label it plainly. Short labels stay on screen; the rest is in each chapter's "i" sheet.

| Where | Figure | Kind of number | Period | Source |
|---|---|---|---|---|
| Opening map | "typical year: N% of its summer birds here" | share of the drawn marks that have arrived (model of a typical year, not a count) | 2014–25 arrival and departure days | E, Y, FL |
| Opening map | arrival and leaving dates, wing shape, grams | median dates; AVONET measurements | 2014–25 | E, Y, S |
| Gains and losses cards | ×21, −56%, "new" | change in the **number of 10 km squares** with breeding evidence (how widespread, not how many) | 1968–72 → 2008–11 | G, M2 |
| Gains and losses cards | "population 2014–24: +48%" | change in the UK **population index** (BBS), "not clear" if the 95% interval includes 0 | 2014–24 | G2 |
| Birds per square | dots on the map | modelled **density**; 1 dot = a quarter of the species' average 2007–09 density (shown live: "1 dot ≈ 11 birds per km²"), capped at 30 dots | 2007–09 or about 2024 | D, M8 |
| Birds per square | "949 birds per km²", tally strokes | modelled **density** summed over the 49 modelled species, not a count | 2007–09 or about 2024 | D, M8 |
| Birds per square | "×2.2" | this square ÷ the average square **in the same view** | same | D |
| Birds per square | "Blue Tit in England: −8% since 2007–09" | country scaling factor as a % | 2007–09 → 2024 | M8 |
| Your square, dawn chorus | "36 of our 59 recorded birds bred here" | number of **species** (with a recording) that bred in the square | 1968–72 or 2008–11 | C |
| Gains and losses, birds now wintering | "857 → 1,351 winter squares"; "● N with winter sightings" | number of 10 km squares (atlas survey); squares with ≥ 2 casual records | 1981–84 → 2007–11; Dec–Feb 2020/21–2025/26 | WI, R1 |
| Gains and losses, wild plants | "×13", "−97%" | ratio of Frescalo **relative frequency**, effort-corrected | 1949 → 2019 | M7 |
| Fungi wheel | petals; "best months" | share of all UK fungi records each week, scaled to each fungus's own peak | 2000–26, all years together | FU |
| River Tay beavers | dots; "39 → 251" | 1 km squares with signs; beaver **territories** counted by survey, not animals | 2012, 2017–18, 2020–21 (2024–26 count only) | K2 |
| Gains and losses, lichens, dragonflies, butterflies, moths | "×5.1", "−67%", "new", "no clear change" | ratio of our own Frescalo **relative frequency**, effort-corrected (how often found, not how many) | 1970–89 → 2010–19 (butterflies, moths) or 2020–26 (dragonflies, lichens) | NG |
| Gains and losses, well-known birds | "−85% in number" | change in the UK breeding **population index** | start year shown → 2024 | SP |
| Gains and losses, wild plants | "● seen in 9 squares 2020–26" | squares with ≥ 1 casual record | 2020–26 | R1 |
| Bird page, "When it is here" | thickness of each week's mark | share of eBird records, scaled to the bird's own busiest week (compares weeks, not species) | typical year 2014–25 | Y |
| Waxwing's page | "×8" | winter reporting rate ÷ median winter (a ratio of shares of records, not a count of birds) | Nov–Mar, 2013/14–2024/25 | Y |
| Flower wheel / early and late springs | petals; "6 d" | effort-corrected share of plant records; days from each plant's own median, median of 14 plants | 2000–19; 2015–26 | F, F2 |
| Spring arrivals | dots, "4.7 days earlier for each °C" | day the reporting rate reaches half its settled level (main arrival, not first bird); Theil–Sen slope with 95% interval, "no clear link" otherwise | 2014–25 (+2026 Birda) | E, A3 |
| Temperature stripes | colours | March–April CET, standard deviations from the 1659–1900 mean | 1659–2025 | T |
| Comebacks | "268 → 2,081" and bars | 10 km squares with ≥ 1 GBIF record in the decade (the last "decade" is 2020–26, seven years) | 1990s → 2020–26 | K1 |
| Bird page | rows of birds, "−85% 1970 to 2024" | UK breeding **population index** relative to 2024, drawn so the biggest year = 20 birds | start year → 2024 | SP |
| Bird page | "49 g ≈ 6 £1 coins" | AVONET mass ÷ 8.75 g | – | SP |

**Fixes made in this audit.**
1. *Tally "×" compared different years.* In the "about 2024" view each square's 2024 value was divided by the 2007–09 national average, so a bird that had declined since (Swift, average now ×0.43 of 2007–09) looked scarce in every square, and one that had increased (Chiffchaff, ×2.07) looked common everywhere. The average is now taken in the same view as the square. 27 of the 49 species moved by more than 15%.
2. *"Each dot ≈ birds per km²" was wrong.* A dot is a quarter of that species' average density, so it means a different number of birds for each species. The hint now shows the live value for the chosen bird.
3. *Dawn chorus said "36 birds".* It was a count of species with a recording, not of birds. Now "36 of our 59 recorded birds bred here" (desktop) or "36 voices" (phone, with the meaning in the i sheet).
4. *"The first Swallow is due in about N weeks."* The date is the main arrival (half the settled level), not the first bird. Now "Swallows usually arrive in about N weeks". The arrival chapter heading and hint now say what the dot marks.
5. *Waxwing "Biggest winter: 2016"* meant the winter 2016/17, and "×7.6 the usual number" was a ratio of reporting rates, not birds. Now "2016/17: reported ×7.6 as often as usual".
6. *Opening map: "N% of the summer population here"* read as a measured count. Now "typical year: N% of its summer birds here".
7. *Gains and losses:* the big figure (range) and the population line (BBS) are now named as different things, with the Corn Bunting as the example where they disagree (−56% squares, +48% birds 2014–24). "No link with spring warmth" is now "no clear link", because an interval that includes zero means "not shown", not "none" (Cuckoo: −3.4 to +0.2 days per °C).
8. *Bird page:* "1970: 20 birds · 2024: 3" read as counts. Now the change in % from the start year, with "drawn to scale: biggest year = 20 birds". Weight shows grams as well as coins.
9. *Comebacks:* "2020s" is 2020–26, and "every square had bird records" is "nearly every" (2,739 of the site's squares in the 1990s).
10. *Header* now says 1968 to 2026; the postcard's address is the live domain.

No figure was found to be computed wrongly against its data apart from (1); the other changes are labelling.

## ST. Six screens (v17)

The site went from ten visualisations to six. No figure was recalculated; they were moved.

| Screen | Holds | Methods |
|---|---|---|
| A year of one bird | unchanged | FL |
| Species that gained and lost ground | birds, wild plants, introduced birds, summer birds now wintering, chosen from one list; from v18 also lichens, dragonflies, butterflies and moths | G, M2, M7, WI, R1, NG |
| Comebacks | unchanged; opens on the Beaver | K1 |
| When wild flowers are out | flower wheel | F |
| How early each spring came | migrant arrivals, or flower timing | E, A3, T, F2 |
| How many birds live in each square | bird numbers, with the dawn chorus as a button | D, M8, C |

- **Three views, so it is clear why a species is there.** "Well known" is a hand-made list of familiar species, whatever happened to them (12 birds, 8 plants). "Gained" and "lost" are rankings: the 10 native birds with the largest rise or fall in breeding squares (G; the number ranked is shown on screen), and up to 8 plants with the largest rise or fall in corrected frequency, by (last + 0.02) ÷ (first + 0.02), among the plants we hold a picture for. Plants outside that set are not ranked, so this is not a national ranking of plants.
- **Well-known birds use a different figure**, and say so: change in UK breeding numbers since the year shown (SP), because birds found nearly everywhere barely change on a map of squares.
- **A bird's figure is not comparable with a plant's.** Birds: squares or numbers. Plants: how often found (M7). Each card names its own.
- **Find one** lists every bird that bred in at least 10 squares in either atlas and every plant with a trend, including those without a picture.
- **Bird year rings were removed.** Each of the 13 birds keeps its own week-by-week strip on its page (Y). Waxwing winters moved to the Waxwing's page. Every bird page now has a list of the other birds, so no page depended on the rings to be reached.
- **Beaver symbols.** ○ now reads "not a planned release", because the Tay and Otter beavers are of unknown origin and did not necessarily come back alone.

**Paper scenes (December 2026).** No figure was recalculated.
- The paper wood (WD) is the opening and carries the site's name. The year of one bird (FL) is the second screen, unchanged. Its town box was removed later in December 2026.
- The paper scenes of risers and fallers (MU) take the place of "Species that gained and lost ground". The cards, maps and species search are all still there, behind "find any species on the maps", and open with the scene's own species first. They sit under "any species". Comebacks (K1, K2) is no longer a screen of its own: it sits beside them under "six that came back", and the River Tay beavers' button opens there. That leaves six screens. Its file is fetched only when it is opened.
- A finished picture of the wood shows first, then the wood itself. The other screens' data, 0.7 MB, waits until the wood is drawn, or 8 seconds, or the reader moves on. The paper scenes load when the reader is about a screen away.
- "Want to help?" (HE) is the last screen, which makes eight: the wood, a year of one bird, how trees came back after the ice (IC), risers and fallers, wild flowers, how early spring came, the birds around you (AR, in place of birds in each square), and this one.

## ST2. One story: the order of the screens and the drawings between them (`site/story.js`)

The eight screens run in one order: a year (the wood, the flowers, one bird), the years differing (springs), the long view (trees after the ice), one lifetime (rising and falling), near you, and what you can do. No figure was recalculated. The first time a screen is reached it lies under a sheet of paper, on which the last picture turns into the new one.

| Leads to | What is drawn | Where it comes from |
|---|---|---|
| Wild flowers | the line of a year closes into the wheel's ring; one bead for each plant | best week of each plant (F) |
| One bird's year | marks leave April and May on the ring and settle over Britain | the screen's own 900 marks (FL). Their path is made up |
| Springs | the same marks gather into one dot for each year | the arrival dates on the screen (E, A3). The bird chosen on the map is carried over if it is one of the eight migrants; otherwise the springs keep their own |
| Trees after the ice | the temperature strip shrinks to the end of a longer line | 1659 to 2025 is 367 years, drawn as 367/11,700 of the line, so true to scale. The colours of the long line are a sketch until it settles as the real strip (IC) |
| Rising and falling | the last sliver of that line grows to fill the page | 1970 to 2024 is drawn as 54/11,700, but never thinner than 3 points so that it can be seen. The steps of the strip under the wood are evenly spaced, not to scale, at its recent end. The birds that rise from it stand for no figure |
| The birds around you | loose marks settle into the map | the map's own marks and colours (AR), thinned to about 1,100 (750 on a phone) |
| Want to help? | pale birds, about half of which regain their colour | a picture only. Neither the birds nor the share stands for a figure |

"Since 1970" is the longest run on the rising and falling screen. Some subjects start later (Red Kite in 1995). "Most are back here by the end of April" is the Swallow's usual dates (E): in every band of the country half of its summer level is reached before 1 May. With reduced motion the finished drawing is shown still, then taken away. Going straight to a screen out of order skips its sheet. A tap or a key opens it.

To keep them smooth: only moving parts are drawn, over paper painted once; whatever lies under a sheet keeps still; the screen after next is not built while a sheet is moving; the drawing starts only after a few easy frames; and it goes by frames shown, so a hitch pauses it and never makes it jump. On a simulated phone (processor slowed 4 times, no graphics chip) the longest gap between frames went from 967 to about 80 thousandths of a second.

## CP. Copy and labels (v19)

All the words on the page were rewritten in plainer language and every visual now carries its own labels. No figure was recalculated. Rules for new text:

- Short, plain sentences. Name the animal and the place. Say what a figure counts, where, and in which years.
- Every visual says on screen what one mark is and what the colours mean. A small line underneath names the source and years. On short phones some of those lines are hidden, and the "i" notes carry them.
- Every map in a drawer or on a card has its own colour key.

Where the wording above (AU) differs from the page, the page now says:

| Before | Now |
|---|---|
| "typical year: N% of its summer birds here" | "N% have arrived, in a usual year" or "N% still here"; "all here for the summer" at 99.5% or more |
| "in number since 1970" | "UK breeding numbers, 1970 to 2024" |
| "N birds per km²" | "about N birds in every square km", with the largest town in the square (from `places.json`) beside the grid reference |
| "−38%, 1949 → 2019" (plant drawers) | "found 38% less often in 2019" |
| "reaches your square around" | "reaches your part of Britain around" (arrival dates are for four latitude bands, not for squares) |

**Corrections made on the way.**
1. *Red Kite.* The page said it was down to a few pairs in mid Wales "by the 1980s". The low point was the 1930s and 1940s, with fewer than ten pairs (BTO BirdFacts).
2. *Dawn chorus.* The notes said every bird that bred in the square sings at once. The page plays at most 14, and now says so.
3. *Winter birds.* "Summer birds that now stay the winter" was too strong. The maps show where a species is found in winter, not that the same birds stayed, so it now reads "Summer birds now seen in winter".
4. *Temperature strip, flower-rim marks, arrival bars and Comebacks bars* had no labels on screen, or none at all. They have them now.

## NG. Butterflies, moths, dragonflies and lichens: change in 10 km squares

**Question.** Allowing for how much people were recording, is each species found more or less widely than it was?

**Input.** GBIF occurrence density map tiles, country=GB, zoom 6, fetched 23 Dec 2026. All GBIF datasets are pooled (Butterfly Conservation, British Dragonfly Society, British Lichen Society, iRecord, iNaturalist and others); some sources are CC-BY-NC, which suits a free site, and each needs crediting. Pixels (about 0.4 km) are placed on the site's OS squares, Great Britain only.
Species taken: the commonest in each group on GBIF: butterflies up to 80 (1,000+ records), dragonflies up to 70 (300+), lichens 350, larger moths 400. Scarcer moths and lichens are therefore missing.
Very common species' tiles have no per-year counts, so they are refetched one period at a time (refill.py). GBIF's old names Eurodryas aurinia and Straminella conizaeoides are merged into the current species.

**Periods.** 1970-89, 1990-99, 2000-09, 2010-19, plus 2020-26 for dragonflies and lichens. Butterflies and moths stop at 2019 because Butterfly Conservation's GBIF datasets do.

**Correction (frescalo.py).** Frescalo (Hill 2012), written here from the published description, not run in the original program. It judges how well each square was searched in each period by how many of the species expected there were found, using the 100 most similar of its 200 nearest squares, then works out how often each species would be found at full effort. The figure is the chance of finding the species in a square whose surroundings suit it. It is NOT a population count, and not a share of all squares. 95% limits: resampling 100 km blocks, 200 times (moths 100).

**A change is "clear" only if** the 95% interval excludes no change; it is at least 0.05; two other benchmark settings (.20, .35) agree; and a direct count, using only squares searched about equally well in the first and last period, agrees with an interval that also excludes zero.
Extra rules: butterflies must match the direction of the published distribution trend (State of the UK's Butterflies 2022, finer scale). Seven failed and are marked not clear, with the reason in "why" (Ringlet, Marbled White, Dark Green Fritillary, Brimstone, Adonis Blue, White-letter Hairstreak, Swallowtail). Lichens: only leafy and shrubby species that amateurs can name, plus Lecanora conizaeoides and Map Lichen, and the change must already show by 2010-19. This leaves out most crusty lichens, where species splits, renaming and fewer specialist recorders create false changes. Moths: hard-to-separate species pairs are left out by hand.

**Checks.** Dragonflies: nine species the British Dragonfly Society names as increasing, colonising or declining all come out in the same direction. Moths: Grey Chi and Autumn Green Carpet (down) and Black Arches (up) match published trends; other named moths were not among the 400. Packed square counts match the source for every species.

**Limits.** Lists of species chosen for the lichen and moth rules are a judgement. Very common species sit near 1 at the start and can hardly rise. Percent and times changes are of the corrected frequency; from a near-zero start show "new", not a multiple. Lichen recording is thinner after 2020.

**File format.** periods; rec (squares with at least a quarter of expected benchmark species found, bitmask, bit 0 = first period, base-32, grid.json order); ranked_from; gained, lost (clear changes, biggest first, by log((last+.05)/(first+.05)), regular migrants and vagrants left out); known (suggested familiar species); sp: la Latin name, m squares recorded (same packing), n squares per period, f/lo/hi corrected frequency and limits per period, pt [first, last, last low, last high, first mid-year, last mid-year], dci limits of the change, clear, visitor, why.
Run order (all in `scripts/new_groups/`): fetch_groups.py, refill.py, merge_syn.py, frescalo.py, export_groups.py, then `scripts/pack_new_groups.py` for the site files.

**On the site (v18).** Four more subjects on the gains and losses screen. Each group is one file in `site/ng/`, fetched only when chosen; `names.json` lists every species for "find one".
- *Figure.* Last ÷ first corrected frequency, as × (when at least doubled) or a percentage. Not clear: "no clear change", with no figure. First frequency under 0.05: "new" if it was recorded in 3 or fewer squares in 1970–89, otherwise "was rare" (Norfolk Hawker, a long-standing resident of the Broads).
- *Lists.* Gained and lost take the first 10 of the export's ranking, or all of them if fewer are clear, then order them by the figure shown. "Well known" is a hand-made list.
- *Map.* Brown: recorded in both the first and last period. Green: last only, where the square was searched in the first. Red: first only, where it was searched in the last. Pale brown: recorded, but the square was not searched well enough in the other period, or the record is from a period in between. "Searched" is the `rec` mask above. The colours are raw records, so the figure is the better guide.
- *Pictures* (`scripts/ill_new_groups.py`; plate and page in `site/ill/_sources.json`). Butterflies and moths: South (1906–08). Dragonflies: Lucas (1900) and Charpentier (1840). Lichens: Smith and Sowerby, English Botany, 1st edition (1794–1808). One figure was cut from each plate, matched by the printed caption; where the old name differs it is kept as `printed_as`. Paper colours were evened out. Old lichen and dragonfly names were matched to today's from general knowledge of the synonyms, not from a checked synonym list. English Botany's Lichen jubatus covered several species now split, Bryoria fuscescens among them. Species with no plate show initials; they stay in the rankings, because leaving out the largest changes would misreport them.

---

## FU. When fungi appear (v19)

**Question.** In which weeks of the year is each fungus found?

**Records.** GBIF records from the UK, 2000–26, counted by day of the year (`startDayOfYear` facet, all years together), for 34 familiar fungi. Field records and specimens only, which leaves out DNA from soil and water samples. Scarlet Elfcup pools *Sarcoscypha austriaca* and *S. coccinea*, which cannot be told apart by eye. Script: `scripts/fungi_fetch.py`.

**Steps** (`scripts/fungi_season.py`).
1. Leave out the first day of every month and 31 December: records that give only a month or a year are stamped with these dates.
2. Add up by week. Divide by all records of fungi that week in the same pool, without lichens (Lecanoromycetes, Arthoniomycetes, Lichinomycetes). This is the same idea as the flower wheel (F).
3. Smooth over 3 weeks, and scale each fungus to its own highest week. The petal is drawn as in F: the year-round minimum and the lowest 30% are dropped.
4. "Best months" run from the first to the last week around the peak with at least half the peak value.

**Second check, and which are shown.** The same curve was made from iNaturalist alone, divided by iNaturalist records of *all* wildlife. A fungus is shown only if the two peaks fall within 6 weeks of each other. Latest run: 21 shown, 17 of them within 3 weeks; Parasol 4, Giant Puffball 5, Jelly Ear and Candlesnuff 6. The iNaturalist sample is small for Scarlet Elfcup (100) and Velvet Shank (45). Chicken of the Woods (14 weeks apart), Fairy Ring Champignon, Chanterelle and The Blusher (10), Stinkhorn (20) and Field Mushroom (8) failed and are left out; Wood Blewit and Collared Earthstar have no second sample. The other five passed too but were left out to keep the wheel readable.

**Limits.**
- A share of all fungi is not a count. When few other fungi are about, a tough winter species takes a larger share, so winter petals are somewhat flattered and summer ones too. That is why the second check is required.
- The dates are when people found and recorded the fungus, all years and all of the UK together.
- The one-line descriptions are general natural history, not results from the data. The page is not a guide to eating fungi and says so.

**Pictures** (`scripts/ill_fungi.py`): Sowerby, *Coloured Figures of English Fungi* (1797–1815); Hussey, *Illustrations of British Mycology* (1847); Cooke (1862, 1881–91, 1894). Names as printed are kept in `site/ill/_sources.json`. Two old names mislead: Sowerby's *Peziza coccinea* is Orange Peel Fungus, and his *Peziza epidendra* is Scarlet Elfcup. His plate cannot show which of the two elfcups it is.

## MU. Rising and falling in 3D paper (`site/flocks.html`)

The third screen of the main site, also a page of its own. Eleven subjects are chosen from one list. Rising: Red Kite, Goldfinch, Chiffchaff, River Tay beavers, lichens on bark. Falling: Starling, Swift, Turtle Dove, Curlew, Greenfinch, High Brown Fritillary. **The figures come from surveys and records. The settings, the shapes of the flocks and all movement are invented**, and the "i" note says so for each subject. The numbers are in `site/3d/subjects.js`.

**How many birds (eight species).**
1. Starting count: UK breeding pairs or territories in 2016 from *Population estimates of birds in Great Britain and the United Kingdom* (APEP 4, 2020). Two birds each.
2. Change to 2024 in the UK breeding population: from 1970 (and 2019 for Starling) from Defra *Wild bird populations in the UK and England*, worksheet 3, "All species" rows; from 1995, 2014 and 2019 from the BBS 2025 trend tables. Red Kite, Swift and Curlew start in 1995, because no comparable 1970 figure exists for them.
3. Level in each of those years, relative to 2024 = 1 ÷ (1 + change). As in SP.
4. Between those years the level moves at a constant yearly rate (a straight line in logs). This also gives the 2016 level that ties step 1 to step 3. The years with a figure are dots on the slider.
5. Birds in a year = 2 × pairs × level(year) ÷ level(2016), shown to two figures with "about" (one figure below 1,000).

| Species | Pairs, 2016 | Birds to 1 paper bird | Birds in each year with a figure (paper birds drawn) |
|---|---|---|---|
| Red Kite | 4,400 | 10 | 1995: 623 (62); 2014: 7,418 (742); 2019: 11,371 (1,137); 2024: 16,905 (1,690) |
| Goldfinch | 1,650,000 | 1,000 | 1970: 1.21M (1,206); 1995: 1.42M (1,416); 2014: 3.08M (3,085); 2019: 3.65M (3,651); 2024: 3.51M (3,513) |
| Chiffchaff | 1,750,000 | 1,000 | 1970: 1.72M (1,724); 1995: 1.68M (1,680); 2014: 3.46M (3,462); 2019: 3.56M (3,558); 2024: 5.50M (5,500) |
| Starling | 1,750,000 | 1,000 | 1970: 18.38M (18,381); 1995: 7.08M (7,077); 2014: 3.58M (3,576); 2019: 3.39M (3,389); 2024: 2.75M (2,752) |
| Swift | 59,000 | 100 | 1995: 244,000 (2,441); 2014: 132,000 (1,321); 2019: 99,700 (997); 2024: 73,500 (735) |
| Turtle Dove | 3,600 | 100 | 1970: 335,000 (3,346); 1995: 118,000 (1,185); 2014: 8,900 (89); 2019: 5,200 (52); 2024: 2,500 (25) |
| Curlew | 58,500 | 100 | 1995: 221,000 (2,211); 2014: 119,000 (1,190); 2019: 114,000 (1,140); 2024: 108,000 (1,083) |
| Greenfinch | 785,000 | 1,000 | 1970: 3.32M (3,317); 1995: 3.27M (3,268); 2014: 1.98M (1,984); 2019: 1.11M (1,105); 2024: 1.15M (1,153) |

*Caveats.* Paper birds stand for different numbers in different scenes, so flocks must not be compared between subjects; the line under the name always gives the scale. The Defra and BBS figures are close but not one series. Only breeding adults are counted: no young birds and no winter visitors.
- **Red Kite:** the rise since 1995 is +2,613% with a 95% range of 1,521% to 4,505%, so the 1995 total could be about 370 to 1,040.
- **Turtle Dove:** recent BBS samples are very small, so the figures since 2014 are rough, and the early totals rest on a 2016 count of only 3,600 territories.
- **Curlew:** the falls since 2014 (−9%) and 2019 (−5%) are not statistically clear. **Goldfinch** has slipped 4% and **Greenfinch** risen 4% since 2019.
- **Swift:** APEP marks 59,000 pairs (43,000–75,000) as probably low.
- **Starling:** the 2016 range (1.55–1.95 million pairs) puts every total 11% lower or higher; the 85% fall does not depend on it. Our loss since 1970 is about 16 million birds; the BTO's own estimate (press release, 11 May 2023) is 20 million. England alone fell further (−90%).

**Subjects with no yearly numbers.** The slider stops only at a survey or period with its own figure.
- **River Tay beavers:** 39 territories (2012), 114 (2017–18), 251 (2020–21), NatureScot Research Report 1274. One paper beaver = one territory, not one animal. Later surveys searched more riverbank, so part of the rise is better looking. Beavers are not placed where the real territories are.
- **Lichens on bark:** how often each species is found where it could live, corrected for recording effort (method in section NG; periods 1970–89, 1990–99, 2000–09, 2010–19, 2020–26). *Parmotrema perlatum* (leafy) .644, .522, .805, .888, .948; *Lecanora conizaeoides* (crust) .961, .941, .818, .593, .317. The number of patches is in proportion to these. On screen only the change since 1970–89 is given (+47% and −67%).
- **High Brown Fritillary:** same method, 1970–89, 1990–99, 2000–09, 2010–19: .303, .112, .058, .033 (−89%). Records stop at 2019. One paper butterfly does not stand for a number of real ones.

**What the drawing does.** Each bird has a fixed random rank and is shown while its rank is within that year's number, drifting out and shrinking as the number passes it, so a few birds on the edge are part-size. "Show the lost" keeps the missing ones as cream paper, so colour plus cream is always the first year's number. For risers, "mark the new" turns everything above the first year's number cream. In the Starling and Goldfinch flocks the birds draw closer together as numbers fall (width × level^0.22), so that it still reads as a flock.

**Movement.** With the device's reduced motion setting on, nothing moves by itself, and the page follows that setting if it changes. The pause button does the same for anyone. While still, "play the years" shows each year or period with a figure in turn, 1.8 seconds apart. Nothing is drawn while the scene is off screen or the tab is hidden. Changing subject turns the page: a copy of the old scene curls away over the new one (`site/3d/turn.js`). While still, it fades instead.

**Size.** The first visit loads about 400 kB compressed, including the first subject. Each further subject adds one picture of 28–111 kB when it is chosen, and its call (40–99 kB) only when "hear one" is pressed. A device that cannot draw 3D gets the old drawing, the slider and the figures.

**Pictures, sounds and code.** The old plates are public-domain scans from the Internet Archive; item and image numbers are in `scripts/cut_plates.py` (and `scripts/cut_starling.py`), which cut them out. The *Lecanora* crust and the settings are drawn in code. Calls are the site's own recordings plus a new Greenfinch (© Rachel, CC BY, iNaturalist observation 275508477), the cleanest of eight clips and clear of tones in `scripts/audio_tones.py`. `site/3d/paper.js` (with `strokes.js`) is a kit for torn-paper scenes, `movers.js` the birds and cards, `scenes.js` the settings. `site/3d/three.min.js` is a small 3D engine of our own, built from `scripts/small_engine.js`; its lighting and shadow sums are those of three.js (MIT), which it replaced in December 2026 (`scripts/small_engine.md`).

---

## WD. A paper wood through the year (`site/wood.html`)

The opening of the main site, also a page of its own. Scrolling walks down a path for a year, starting on today's date. **When things are out comes from records. The wood, the sizes, the movement and what grows beside what are invented**, and the "i" note says so. Everything in sight shares one date, the date where the walker stands: one week is 5 units of path.

**Weekly curves** (`scripts/wood_season.py`, written to `site/3d/wood.json`). Each subject has a level from 0 to 1 for each week. Every card has a fixed rank and stands while its rank is below the level, so more of them stand nearer the best weeks. Levels are scaled to each subject's own best week and can't be compared between subjects.
- **Flowers (6):** the petals of section F, kept only inside the flowering months of the Plant Atlas, easing in and out over two weeks. Without that step early leaves would count as flowers (Bluebell leaves are recorded from February).
- **Fungi (7):** the curves of section FU, drawn as petals in the same way.
- **Birds (6):** the typical year of section Y, less its lowest value and the lowest 15%. Label dates are the median national arrival dates in section E (Chiffchaff, Willow Warbler, Cuckoo); Willow Warbler departure and the winter visitors are from section Y. "Over three times as many as in 1995" for the Chiffchaff is the BBS change of +227%, 1995 to 2024 (section MU). The Robin is shown all year with no curve.
- **Butterflies (3), new:** iNaturalist records per day of the year in the UK, 2000-26, from GBIF, divided by iNaturalist records of all wildlife, by the steps of section FU. Second check: all GBIF records of the species divided by all butterfly records. Peak weeks, first and second: Brimstone 14 and 15, Speckled Wood 35 and 36, Silver-washed Fritillary 29 and 29. Purple Emperor (270 records) was left out as too few.
- **Leaves, new:** 5,131 "Leaves" notes on UK iNaturalist observations of eight woodland trees (two oaks, Beech, two birches, Hazel, Field Maple, Hornbeam), all years, fetched 23 December 2026. Share of notes each week that say breaking buds, green, coloured or none, smoothed twice over 3 weeks. Leaves on = green + coloured + 0.35 x buds, less a tenth for noise. Leaves turned = coloured / (green + coloured) from late July, never falling back.

**The signpost.** On the main site a signpost stands where the year ends, with a board for each scene that follows. It is part of the page and shows no data. If a scene is added, renamed or taken away, change the boards and the two counts ("seven more", "first of eight") in `site/index.html`.

*Caveats.* All curves pool the whole UK and many years. The leaf notes are few (about 100 a week) and nearly half are Hazel. They say how many trees had *any* green leaves, so the paper wood fills out sooner in April than a real canopy does. In mid-winter Hazel is noted for its catkins, which favours "no leaves". Lichens on the trunks don't change with the season; "found more often than in the 1970s and 80s" is *Parmotrema perlatum*, +47% (sections NG and MU).

**Today and the hour.** The walk starts in the middle of the current week (UK date), and the sun's height is worked out for that moment from the date, the time and the place (declination and equation of time; within about half a degree) for 52.5° N, 1.5° W. Below 4° it says dawn or dusk, below -6° it says after dark. The colours of dusk and night are painted, not measured, the moon does not follow its real phase, and the hour fades to plain daylight over the first week and a bit of walking. `?now=2026-05-01T05:30Z` shows another moment.

**Standing still.** After three seconds a bird lands, then a plant or mushroom comes up beside the path, then a butterfly comes over. Each is drawn by chance from the subjects whose level is above 0.35 at that date (a Robin six times in ten or more). They leave when the walk goes on. With reduced motion they fade in as a new still picture after 3.5 and 7.5 seconds.

**Pictures** (`scripts/cut_wood.py`): cut from the plates in `site/ill/_sources.json` into six files by season (`site/3d/cut/wood-*.webp`), each fetched about five weeks of walking before it is needed. The Bluebell's faded bells are recoloured towards blue. All leaves are one drawn oak leaf, tinted.

**Speed.** A finished picture of the current week (`site/3d/poster/`, made by `scripts/wood_posters.js` from the wood itself, in daylight, for the whole UK) is shown first, and the 3D fades in over the same view. The wood is made in stretches of 20 units just ahead of the walker and thrown away behind. When you stand still the wood is drawn once and then only the birds, butterflies and falling leaves are drawn over it, 30 times a second at most. Nothing is drawn off screen or while the page is hidden, and slow devices get a softer picture. Measured on 23 December 2026 in a headless browser (390 x 664, 1.6 Mbps, 150 ms, processor slowed four times), before and after: something to look at 6.6 s and 1.6 to 1.8 s; the living wood 6.6 s and 4.1 to 4.4 s; longest freeze 2.3 s and 0.5 s; first download 742 and 502 kB. Drawing without a graphics chip at twice the pixels, middle of four dates: about 400 and 250 ms a picture while walking, 400 and 28 ms while standing still. Risers and fallers, the same way: first picture 2.3 s and 1.4 s, living scene 2.3 s and 3.4 s, longest freeze 1.0 s and 0.4 s, download 483 and 458 kB. No real phone has been measured.

**The path** is one strip of paper. Its edges depend only on the place (`verge` in `site/3d/wood.js`), so the pieces it is made in meet exactly; the ground sheets under it show their cream tear only here and there, well away from it. `#first` in `site/index.html` repeats the same sums. A name is shown only while its subject is in view and nothing of another kind stands just in front of it.

**Movement.** With reduced motion on, or the pause button pressed, the walk becomes 25 still pictures that melt into each other, and nothing else moves. Without 3D the page shows the calendar as a chart, which is also in the "i" note.

**Rerun:** `wood_fetch.py raw.json`, `cut_wood.py PLATES site site/3d/cut atlas.json`, `wood_season.py raw.json atlas.json site`, then `wood_posters.js` and `check_first.js` (see their first lines) after any change to how the wood looks.

## HE. Want to help? (the ending, `site/help/`)

The last screen: a paper garden with four things to tap (one creature, home, join in, give). It draws nothing from the site's own data. Every sentence, figure and link is in `site/help/data.js`, and each creature's sources are the links under its "Read more".

- **Who is recommended.** The RSPB and the Wildlife Trusts, then groups that work with a species on this site. Nobody paid. The buttons go to each group's own page.
- **"What's behind it" keeps the doubt in.** Where the cause is not known (Swift, Starling) it says so. Nothing people did is credited for the Chiffchaff. "Does it work?" appears only where there is something to report, and says when a local gain has not changed the UK trend.
- **What kind of number.** Swift: nests in use in one suburb of Winchester, 2018 and 2026. Turtle Dove: estimated breeding pairs in western Europe, 2021 to 2024. High Brown Fritillary: butterflies counted at one Welsh site. Crane and White Stork: UK pairs or young in the year named. Long grass: butterfly numbers in gardens with long grass against gardens without, Butterfly Conservation's garden counts ("up to" is the study's upper figure). House Sparrows: a link found across 615 gardens, not a proof of cause.
- **Pictures.** White-tailed Eagle, Crane, White Stork and Pine Marten are cut from plates the site already uses (`site/ill/_sources.json`) by `scripts/cut_returned.py`. The rest come from MU and WD.
- **Dates.** A sentence with a date in it lives in `DATED`, with a line for before, during and after, and the page picks one by the day in the UK. So the Big Garden Birdwatch line stops naming 2027 once 31 January has passed. Facts that age without a set day, here and elsewhere on the site, are listed in `CHECK` with a day to look again. `node scripts/dated.js` lists both. Add `?now=2027-01-30` to the address to see the page on another day.
- **Links to it.** `#help` opens the site on this screen, and `#help=curlew` on one creature. The risers and fallers (MU) and the six that came back (K1) each open their own creature here.
- **If it fails to load**, links to the Wildlife Trusts and the RSPB stay in its place.

## AR. The birds around you (`site/around/`)

The screen that took the place of "How many birds live in each square" (D, M8, C). A reader drags a ring or types a town, and sees every bird that a spring survey walk near there would meet, one drawing for each. **The numbers come from survey counts. The colours, brush marks and places of the groups are drawing.**

**Why the old one was replaced.** The BTO bird numbers model (D) is good for comparing places for one bird. It should not be used to compare one bird with another in a place, which the old tally, its "birds in every square km" total and the loudness of the dawn chorus all did. Near Maidstone it puts Whitethroats above Blackbirds, where survey walks meet about 2 against 13. The old "about 2024" view also moved whole countries by one trend each, so no local change could show.

**Input.** *The Breeding Bird Survey of the United Kingdom*, 1994–2024 (BTO/JNCC/RSPB, doi 10.5281/zenodo.18598453, CC BY-NC): every count on every survey of 1 km squares drawn at random, walked early on two spring mornings along two 1 km lines. Also the BTO model (D) for the finer pattern of each bird.

**Steps.**
1. `prep.py`. Birds of one kind are added up over all distances and sections of a visit, and the higher of the two visits is kept, as the BTO does. A square walked that year with none seen is a nought. Extra upland and woodland squares, and squares next to others, are left out because they were not part of the random draw.
2. `fit.py`. Two periods: "the 1990s" is 1994–98, and "now" is 2019 and 2021–24 (hardly anyone could walk in spring 2020). 2,370 and 4,411 squares.
3. For each bird, the model's 2007–09 pattern *q* gives the shape. A little (3% of the bird's average) is added everywhere so that no place is ruled out.
4. Near each 10 km square, birds counted ÷ (walks × *q*) gives how far to stretch the pattern up or down. Squares are weighted by distance with a bell curve (standard deviation 30 km), widened to 40, 55, 75, 100 or 140 km until both periods have the weight of 60 walks. 30 km is enough for 64% of places. Half a walk at the bird's overall rate is added, to steady places with few walks.
5. Birds met = *q* × that stretch. This is "birds met on a walk", not birds living there. Shy and quiet birds are met less often than they should be.
6. `pack.py` keeps each figure as one byte, on a square root scale up to the bird's highest.

**What is drawn.**
- *The crowd.* One drawing for each bird met, rounded to whole birds. Pale shapes make up the difference where more were met in 1994–98. A bird that rises has no pale shapes. The total in the sentence adds the unrounded figures and is rounded to the nearest 10. Drawn sizes follow real sizes, pulled closer together. Birds keep one size wherever the ring goes, except in the fullest tenth of places, where all shrink a little to fit.
- *The painted map.* One brush mark stands for about 18 birds met. Neighbouring marks lean to one colour so that the paint flows, but each mark is ranked against those within about 20 km, so every small area keeps its true mix.
- *One bird's map.* Solid paint is now, and pale paint is what has gone since 1994–98. An average square has 5 marks in the bird's better period, and the fullest stop at 24.
- *The ring* rests on one of the 1,100 biggest towns if there is one within about 40 km when let go. The list has 4,302 towns (GeoNames, P). The page does not ask for the reader's location. It starts at Maidstone.
- *The dawn chorus.* Up to 12 of the birds met most, from the 29 of these with a recording. Loudness = 0.1 + 0.4 × √(birds met ÷ 30).

**Fixed parameters.** 30–140 km, 60 walks, 3%, half a walk.

**Check.** `fit.py … test` splits the squares into ten parts and predicts each part from the other nine. Share of the variation (deviance) explained, for the middle bird of the 49:

| Period | A plain local average | This method | Better for |
|---|---|---|---|
| 1994–98 | 0.170 | 0.217 | 43 of 49 birds |
| 2019–24 | 0.169 | 0.217 | 48 of 49 birds |

One walk varies a great deal from the next, so no method explains most of it. The figures are right for an area, not for one field.

**Caveats.** 49 common birds, those in the BTO model. Gulls, geese, Pheasant and town pigeons are not included, so the true total is higher. Northern Ireland is not covered. The Highlands and islands have the fewest walks, so figures there borrow from up to 140 km around. The pattern *q* is from 2007–09 for both periods, so a change inside a 30 km area is not shown.

**Pictures.** `cut.py` cuts 23 birds from Lilford's plates; the rest are smaller copies of pictures already on the site. Sources are in `site/around/sources.json`. The Carrion Crow and Jackdaw had the brown taken out of the old ink, and the Crow's head is lifted by turning it 24 degrees. Coastline: Natural Earth 1:10m (public domain).

## IC. How trees came back after the ice (`site/afterice/`)

**What it shows.** The land as 100 patches. A paper tree is one patch under that kind of tree, a tuft is one patch of open ground. 25 steps from 11,700 years ago to now, for England and Wales or for Scotland.

**Source.** Fyfe, Githumbi, Trondman, Mazier, Nielsen, Poska, Sugita, Woodbridge, LandClimII contributors and Gaillard (2022), PANGAEA, doi 10.1594/PANGAEA.937075, CC BY 4.0. Method paper: Githumbi and others (2022), Earth System Science Data 14, 1581. It gives the share of land under 31 plant types in cells of 1° by 1°, worked out from pollen in lakes and bogs with the REVEALS model.

**Why not plain pollen counts.** A first sketch used shares of pollen. They mislead: alder, pine and birch shed a great deal and look far too common, while hazel looks scarce. REVEALS corrects for how much pollen each plant sheds, how fast it falls, and the size of the lake or bog.

**Steps** (`scripts/afterice/make.py`)
1. England and Wales: cells from 50 to 55° N, without Ireland. Scotland: cells from 55 to 59° N. Cells on the border are whole cells, so the line is rough.
2. Keep only cells the authors grade as reliable (grade 1) in that step. With every cell in, two cells resting on a single bog each put 70 to 80% hazel in the oldest steps, which is probably a dating fault. From then on the two versions agree closely.
3. Average the cells, each counting the same.
4. Ten kinds are drawn by name. The other woody types become "other trees". Wooded is 100 less open ground (heather and heath, grasses, sedges, other herbs and cereals). Hazel and willow count as woodland, as they do in the source.
5. Round to 100 whole patches, giving the spare ones to the largest remainders. A kind too rare to win a patch is not drawn. The strip under the wood and "its most" use the figures before rounding.

**Invented.** Where each tree stands, its size and its shape. A tree keeps its place from step to step while the figures allow.

**Limits**
- The places behind each step change. England and Wales rest on 3 to 5 cells before 9,700 years ago, and on 5 in the last step. Only one of their cells has good data throughout. Small ups and downs mean nothing.
- The source gives standard errors for each cell. They are not shown.
- The model assumes a flat, even countryside, and its pollen yields come from today's plants.
- The last step runs from 1850 to about the present, so it is not a count of today's woods. It gives 15% wooded for England and Wales and 11% for Scotland. The National Forest Inventory (2025) gives about 10% for England, 15% for Wales and 19% for Scotland. The gap in Scotland is mostly modern conifer planting.
- Years are before 1950, as in the source. The five youngest steps are shown as calendar dates, rounded.

**Words.** Each step has one line, checked against the figures above. Those about people and the sea (farmers, Stonehenge, Skara Brae, Romans, Domesday Book, the sea cutting Britain off, peat, felling of old pinewoods) are general history and not drawn from this data. The fall of elm is put down to disease and farming as suspects, because the cause is still argued over.

## WH. The flower wheel in cut paper (`site/wheel/`)
The figures are those of F (plants) and FU (fungi). Only the drawing changed, with one addition:
1. After the year-round minimum and the lowest 30% are dropped, only the **unbroken run of weeks round the plant's peak week** is drawn. A few plants had stray records months away from flowering (Annual Knawel and Meadow Saffron in late December), which drew thin petals in weeks when nothing is out. Those weeks are now left out of the petal, and nothing else uses the trimmed values.
2. The wheel is a smooth curve through the weekly values, all scaled to the same longest reach. Broader petals lie further back, so short seasons stay visible. Overlap means nothing.
3. Petal colours are the flower's or fungus's own, chosen by eye (`COLOUR` in `wheel.js`). They are not data.
4. The wheel opens on the plant nearest its best this week. If none reaches half its peak, it opens on the next one that will, and says "next to flower".
5. The standing plants are cut from the same public-domain plates as the round pictures: `python3 scripts/cut_wheel.py site site/wheel <contact sheet.png>`, settings in `scripts/cut_wheel.json`. Four species have no usable cut-out and keep the round picture. Their size on screen is not to scale.
6. **Light.** `<html data-light>` is `night` when the sun is more than 6° below the horizon at 52.5° N, `low` up to 4° above it, otherwise `day`. This uses the clock alone, never the visitor's place. Add `?now=2026-05-01T05:30Z` to see another moment.

7. **Reaching every plant.** Petals overlap, so a bead stands round the edge for each one, near its best week. Beads are moved apart until each is at least four fifths of an even share from the next, so a bead shows the order of the seasons and only roughly the date. A plant can also be chosen by the arrows, from the list, or by pressing the same spot again.
8. **The ending** uses the same paper and light (`site/paper2d.js`). The bird's year, the springs and the birds around you keep their own look.
9. **Between the screens**, strips of torn paper open while the page moves (`site/seams.js`), and a few paper birds cross the first time each screen is reached (`site/cross.js`). Both are decoration and stand for no figure. Neither runs when motion is turned off.
10. **Zooming on a phone.** Nothing that spans the page may take its place from `getBoundingClientRect()`, whose values can shift sideways while the page is zoomed. Use `fromLeft()` in `paper2d.js`. Snapping is off while zoomed.

## SP2. How the page loads (from the speed work of December 2026)
- The first picture of the wood is fetched first, then the 3D code with four small starter fonts (the letters the first screen needs, `fonts/*-first.woff2`), then the full fonts (`fonts/fonts.css`). If the first screen's words change to use new characters, those fall back until the full font arrives.
- Later screens are built in slices of about 7 ms (`site/slowly.js`), so they do not hold up the one being read.
- Simulated slow phone (1.6 Mbit/s, 150 ms delay, processor slowed 4 times, no graphics chip), before and after: first picture 2.3 s to 1.1 s, wood moving 5.2 s to 4.1 s, longest freeze during the bird's year 0.64 s to 0.25 s and during the flower wheel 0.93 s to 0.08 s. Not measured on a real phone.
- **The very first picture** (`#first` in `site/index.html`) is drawn by a short script inside the page, so it needs no other file: the same path, ground, trunks, limbs, leaves and colours as `3d/wood.js` for the current week, worked out with the same sums and the same seeded chances, in flat paper. The finished picture then fades in over it. After a change to the wood run `node scripts/check_first.js`, which lays the two side by side.
- **Life while the 3D loads** (`site/3d/alive.js`): the tree tops sway, leaves fall, butterflies wander and birds cross. Which ones follows the weekly curves of section WD (birds above 0.3, butterflies above 0.25, leaves by the same rule as the 3D); how many, and the way they fly, is invented. The browser moves them without the page's own code, so they don't stop while the 3D is being made. None of it with reduced motion, or while the wood is held still.
- Simulated slow phone as above, 23 December, before and after: a wood on screen 1.1 s and 0.55 s; something moving 4.2 s and 1.1 s; the 3D itself 4.2 s and 4.3 s.

## How to rerun everything

```
python3 -I scripts/load.py RAW WORK            # parse atlases and plant hectads, build grid
python3 -I scripts/analyse.py WORK             # per-square summaries
python3 -I scripts/bbs.py RAW/gov/bbs2025.xlsx WORK/bbs_trends_2025.csv
python3 -I scripts/dens.py WORK RAW            # BBS density per 10 km square
python3 -I scripts/robust.py WORK RAW          # M1-M6 checks + sensitivity tables -> WORK/v3
python3 -I scripts/ebird_fetch.py RAW/ebird    # ~5,600 cached GBIF queries, about 45 minutes
python3 -I scripts/ebird_arrival.py RAW/ebird/counts.csv WORK/v3
python3 -I scripts/ebird_cet.py WORK/v3/ebird_arrival_by_year.csv RAW/clim/cet.txt WORK/v3
python3 -I scripts/make_v3.py WORK RAW SITE    # site data files from the checked outputs only
python3 -I scripts/make_v4.py WORK RAW SITE    # density, winter, flower clock, long temperature
python3 -I scripts/ebird_fetch.py RAW/ebird full   # full-year run, about an hour
python3 -I scripts/ebird_year.py RAW/ebird/counts_full.csv WORK/v4 SITE
python3 -I scripts/plant_lat.py RAW/pa/PA2020_apparencyData WORK/v4   # tested, not shown
python3 -I scripts/fetch_audio_inat.py RAW/audio         # recordings + credits, about 2 s per species
python3 -I scripts/spectro.py RAW/audio SKETCH/spec.json
python3 -I scripts/avonet.py RAW/avonet/AVONET1.xlsx SKETCH/traits.json
python3 -I scripts/radar.py RAW/radar SKETCH/radar.json
python3 -I scripts/names.py SKETCH
python3 -I scripts/comebacks.py site/grid.json WORK/comebacks_raw.json   # ~880 map tiles, a few minutes
python3 -I scripts/comebacks_export.py WORK/comebacks_raw.json site/comebacks.json
python3 -I scripts/fetch_audio_best.py RAW/audio2      # cleanest of up to 8 clips per species, about an hour
python3 -I scripts/geo.py RAW/geo SITE                  # postcode sectors, districts, towns -> 10 km squares
python3 -I scripts/ods_json.py RAW/gov/Wild_bird_populations_in_the_UK_and_England.ods RAW/gov/wild_birds_2025.json
python3 -I scripts/species_page.py RAW/gov/wild_birds_2025.json SITE   # long-run trends + song ink for the bird pages (SP)
python3 -I scripts/cut_returned.py             # the four extra pictures in the ending (HE)
python3 -I scripts/around/prep.py RAW WORK       # Breeding Bird Survey counts, one per square, year and bird (AR)
python3 -I scripts/around/fit.py WORK SITE       # birds met on a walk; add "test" for the check
python3 scripts/afterice/make.py RAW/reveals site/afterice/ice.json   # trees after the ice (IC); its files are listed at the top
python3 scripts/around/cut.py WORK               # birds from Lilford's plates; look before copying
python3 -I scripts/around/pack.py WORK SITE
node scripts/dated.js                          # dated lines that have run out, and facts due another look (HE)
```
Random seeds are fixed (42 for M3/M6, 7 for E), so reruns give identical numbers.
