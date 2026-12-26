# The Shifting Field

A static data-visualisation site on how Britain's birds and plants have shifted: range changes across the BTO bird atlases and the BSBI Plant Atlas, spring arrival dates against Central England temperature, and recordings and illustrations of the species involved.

- `site/` is the whole site: `index.html` plus its JSON data, `ill/` illustrations and `audio/` recordings. It is served as-is (see `vercel.json`); there is no build step.
- `METHODS.md` describes the sources, definitions and caveats behind every figure.
- `scripts/` holds the Python used to fetch the raw data and produce the site JSON. Raw data is not included; the sources are listed in `METHODS.md`.

The page loads `birds.min.json` and `dens.min.json`, lossless packed copies of `birds.json` and `dens.json` (the readable originals stay in the repo). The opening map loads `grid.min.json` and `dens.first.json`, cut-down copies holding only what it draws; `dens.flock.json`, the other birds in its picker, follows straight after. After changing `birds.json`, `dens.json`, `grid.json` or the opening map's list of birds, run `python3 scripts/pack.py`. Round vignettes use the small copies in `ill/t/`; after adding an illustration, run `python3 scripts/thumbs.py`.

To preview locally: `cd site && python3 -m http.server`.

Lichens, dragonflies, butterflies and moths live in `site/ng/`, one file per group, each fetched only when a visitor chooses it. `scripts/pack_new_groups.py` makes them. `site/fungi.json` and `site/tay.json` are also fetched only when chosen. The rivers in `site/tay.json` are OpenStreetMap data under the [ODbL](https://opendatacommons.org/licenses/odbl/).

The main page opens with a 3D paper wood to walk through for a year, starting today (METHODS section WD) and has eleven paper scenes of wildlife that is rising or falling (section MU). Both live in `site/3d/` and are mounted into `index.html`; `site/wood.html` and `site/flocks.html` show each one alone.

"How trees came back after the ice" (METHODS section IC) lives in `site/afterice/`, and `site/after-the-ice.html` shows it alone.

"The birds around you" (METHODS section AR) lives in `site/around/` and loads, about 0.7 MB, when a reader is about a screen away. `scripts/around/` makes its files.

The screens are in story order, and `site/story.js` draws how each one turns into the next (METHODS section ST2). After moving, adding or removing a screen, update its list, the signpost in `index.html`, `seams.js` and `cross.js`.

Fonts are served from `site/fonts/` rather than Google Fonts.

`vercel.json` also sets the security headers. The content security policy allows only the site's own files, so a new outside image, script, font or data source has to be added there. A local preview does not apply these headers; check a Vercel preview.

Visits are counted with Vercel Web Analytics through `site/visits.js`, on the live address only. It sends the page's address without anything after `?` or `#`, and readers can switch it off under "Privacy and visit counts" in the footer. Counting needs Web Analytics switched on for the project in Vercel.

## Licences

This is a non-commercial project. Several sources, including the BTO bird atlas data and many of the bird recordings, are licensed CC BY-NC, so the site and any reuse of its data or media must stay non-commercial. Each recording and illustration is credited on the site, with the full list in `site/credits.json` and `site/ill/_sources.json`.
