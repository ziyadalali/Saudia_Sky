<p align="center">
  <img src="logo.svg" alt="Saudi Sky سماء السعودية — Isotherm Dome logo" width="168">
</p>

<h1 align="center">Saudi Sky — سماء السعودية</h1>

<p align="center">
  A live temperature map of Saudi Arabia: 250 cities and towns, Arabic/English,
  light/dark, in a quiet editorial design. No framework, no build step —
  plain HTML, CSS, and vanilla JavaScript.
</p>

<p align="center">
  <strong>Live demo:</strong> <a href="https://ziyadalali.github.io/Saudia_Sky/">https://ziyadalali.github.io/Saudia_Sky/</a>
</p>

![Saudi Sky — Arabic, dark](docs/screenshot.svg)

![Saudi Sky — English, light](docs/screenshot-en-light.svg)

*Actual screenshots of the running site with live Open-Meteo data (21 Dec 2026, 02:27 AST).*

## Features

- **250 cities/towns** across every region, denser in Asir/Tihama and on both
  coasts, with Arabic and English names (GeoNames).
- **Real geography** — the heat field is clipped to the actual Saudi boundary
  (geoBoundaries / OpenStreetMap, islands included), with neighbouring
  countries and seas labelled in place.
- **Smooth temperature field** — inverse-distance-weighted interpolation
  between the 250 points, rendered as a continuous colour ramp
  (slate → teal → sand → amber → rust). Colours are exact at city points and
  estimated between them; the footer says so.
- **Wind layer** — animated particles advected through the interpolated
  wind field, contained inside the Kingdom.
- **Editorial rail** — a headline computed from the live data
  («الشمال بارد، والساحل دافئ» / "Cold north, warm coast"), the Kingdom
  average as one large numeral, and ranked warmest/coldest lists.
- **City detail** — feels-like, humidity, wind, sunrise/sunset, a 24-hour
  curve, and a 7-day forecast, fetched on demand and cached.
- **Bilingual, both directions** — عربي/EN toggle flips the whole UI
  RTL/LTR; search works in both languages in both modes. City names always
  show both languages.
- **Light/dark** with the same temperature ramp in both (the ramp is data,
  not decoration). Theme, language, and °C/°F persist.
- Map locked on Saudi Arabia, label decluttering, keyboard support (`/` to
  search, `Esc` to close), ARIA live announcements, 44px touch targets,
  mobile bottom-sheet layout.
- Typography: [Thmanyah](https://font.thmanyah.com) Serif Display for the
  headline and big numeral, Thmanyah Sans for the interface, with Arabic
  system fallbacks.

## How it works

```
Browser ──fetch──▶ Open-Meteo API (chunked, 50 locations/request)
   │
   ├─ localStorage cache (45 min) ── stale fallback with timestamp
   ├─ IDW interpolation ──▶ canvas heat field, clipped to boundary
   └─ wind particles ──▶ advected through interpolated wind field
```

- **Data:** [Open-Meteo](https://open-meteo.com) current conditions for all
  250 points in 5 chunked multi-location requests, ≤10 variables each.
  City forecasts (24h/7-day) load on demand per city and cache for 3 hours.
- **Rate-limit budget:** Open-Meteo's free tier allows 10,000 weighted
  calls/day and each location counts at least 1 call. A full refresh costs
  250 calls; with the 45-minute client cache, a visitor triggers at most
  ~32 refreshes/day in the worst case, and typical visits cost one. The
  design target (250 points hourly + top-20 cities every 15 minutes ≈
  7,500 calls/day) is what a future server-backed version would use; the
  static version stays far below the limit per visitor.
- **Interpolation, honestly:** the field between cities is an estimate
  (IDW, power 4). It is exact at the 250 measured points and smooths over
  microclimates — Asir's mountains vs. the Tihama coast is where more
  points help most, which is why the south-west is denser.
- **Map:** hand-rolled Web Mercator projection on canvas. No map library,
  no tile dependency — the boundary and neighbour polygons are bundled as
  local data, so the map cannot break because a CDN did.

## Run locally

No build step. Either open `index.html` directly, or serve the folder:

```bash
python3 -m http.server 8000
# http://localhost:8000
```

All paths are relative, so it works from a GitHub Pages project subpath
(`/Saudia_Sky/`) unchanged.

## Tech

Vanilla JS (ES2020), Canvas 2D, CSS custom properties for theming.
Data files are generated once and committed:

- 250 cities from GeoNames (CC BY 4.0), bundled in `assets/`
- Saudi + neighbour boundaries from geoBoundaries, bundled in `assets/`
  gbOpen ADM0 (OpenStreetMap, ODbL), simplified

## Data sources & attribution

- Weather: [Open-Meteo](https://open-meteo.com) — free tier is
  **non-commercial use only**; data CC BY 4.0.
- Boundaries: [geoBoundaries](https://www.geoboundaries.org) / OpenStreetMap
  contributors (ODbL).
- City names/coords: [GeoNames](https://www.geonames.org) (CC BY 4.0).
- Font: Thmanyah, loaded from CDN per its licence (website use permitted;
  font files are not redistributed in this repo).

## Licence

Code: MIT (see `LICENSE`). Data and font licences above apply separately.

## Roadmap

- Server-backed version on an Oracle Always Free VPS + `.sa` domain, with
  scheduled refresh (250 hourly + top-20 every 15 min) so every visitor
  shares one cache.
- ECMWF Open Data GRIB grid (0.1°) for a true model field instead of
  interpolation.
- Historical comparison ("colder than yesterday by 4°") and dust/air-quality
  layers.

Built by [Ziyad Alali](https://github.com/ziyadalali).
