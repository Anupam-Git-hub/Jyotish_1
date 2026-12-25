# Purba Bharatiya Lagna Chart (ପୂର୍ବ ଭାରତୀୟ ଲଗ୍ନ ଚକ୍ର)

A bilingual (**Odia / English**) Eastern Indian fixed-sign Lagna Chart generator with **three synchronized views**: **NASA JPL Horizons**, **Swiss Ephemeris v2.10.03 (WebAssembly)**, and a side-by-side **Compare** view with exact arcsecond differences.

## Features

- **Swiss Ephemeris Window (100% Static In-Browser)**
  - Runs **Swiss Ephemeris v2.10.03** (`swisseph-wasm`) directly inside the browser with bundled ephemeris data (`~1800–2400 AD`), requiring **zero backend server**, external network calls, or native C++ builds.
  - Also exposed via `GET /api/swiss/chart` when running the optional Express server.
  - Uses exact `SEFLG_SWIEPH`, `SE_MEAN_NODE`, `SE_TRUE_NODE`, `houses()`, and true-equinox-aligned `get_ayanamsa_ex_ut()` for Lahiri, Raman, KP, Tropical, and Biraja custom calibration.
- **NASA JPL Horizons Proxy (Optional Backend — `GET /api/chart` & `GET /api/chart/stream`)**
  - Sequentially queries `https://ssd.jpl.nasa.gov/api/horizons.api` for apparent geocentric ecliptic longitudes (`CENTER='500@399'`, `QUANTITIES='31'`, `CSV_FORMAT='YES'`) across Sun (`10`), Moon (`301`), Mercury (`199`), Venus (`299`), Mars (`499`), Jupiter (`599`), and Saturn (`699`).
  - Fetches a 2-point span (`t` and `t + 1h`) per body inside one request to derive daily speed (`°/day`) and exact retrograde flags across `360° → 0°`.
  - Caches planetary longitudes in memory and atomically on disk (`.cache/horizons-cache.json`) keyed by `(utc_iso_minute, body_id, 500@399)`.
  - **Lagna (Ascendant)** is always calculated from the exact `HH:MM:SS` UTC second (never cached by minute) using GMST → GAST (with nutation `Δψ` and true obliquity `ε`) → LST → quadrant-safe `atan2`.
  - Streams real step-by-step progress over SSE. If deployed **without** the Node.js backend (e.g., on GitHub Pages or another static host), the NASA JPL tab and JPL side of Compare honestly display **No NASA JPL data available** instead of substituting placeholder data.
- **Compare Mode (`Δ JPL vs Swiss`)**
  - Displays both **Purba Bharatiya SVG charts** side by side with an arcsecond difference table across Lagna, Sun–Saturn, Mean Rahu/Ketu, and True Rahu/Ketu (when the JPL backend is available).
- **Purba Bharatiya SVG Chart & Localization**
  - Fixed-sign 3×3 grid with diagonally split corners, **Mesha (ମେଷ)** at top-center, counter-clockwise mapping, per-chamber `<clipPath>` safety, Lagna marker, toggleable house numbers from Lagna, and **`x/y`** (Moon's 1-indexed Nakshatra / Moon's 1-indexed Rashi) in the center square.
  - Instant toggles for **ଓଡ଼ିଆ / English**, **Arabic (`123`) / Odia (`୧୨୩`) numerals**, and **Both / Mean / True** Rahu & Ketu nodes (both pairs remain visible in the data table with their arcminute delta).
  - Quick location presets covering major Odisha cities: Bhubaneswar, Cuttack, Puri, Jajpur (Biraja), Baleshwar, Baripada, Keonjhar, Bhadrak, Rourkela, Sambalpur, Berhampur, Angul, Jharsuguda, Balangir, Koraput, and Jeypore (plus Kolkata and New Delhi).
  - Collision-free Odia abbreviations (`ଗୁ` for Guru/Jupiter so `ବ` never collides across ବୁଧ, ବୃହସ୍ପତି, and ବକ୍ରୀ), plus **SVG** and **JSON** export.

## Project Structure

```text
├── server.ts                          # Express server: JPL proxy, Swiss Ephemeris WASM, Vite middleware
├── src/
│   ├── App.tsx                        # Main workspace, window switcher (JPL / Swiss / Compare), form & controls
│   ├── index.css                      # Tailwind v4 tokens, Odia font stack & tabular numerals
│   ├── main.tsx                       # React entry point
│   ├── components/
│   │   ├── PurbaBharatiyaChart.tsx    # Eastern Indian fixed-sign SVG renderer (x/y center)
│   │   ├── DataTable.tsx              # Planetary positions table (Mean & True nodes)
│   │   └── ComparisonPanel.tsx        # Arcsecond JPL vs Swiss diff table
│   └── shared/
│       ├── astronomy.ts               # Shared types, Lagna, ayanamsas, Meeus nodes & offline fallback
│       ├── swissEngine.ts             # Shared static Swiss Ephemeris WASM engine (browser + Node)
│       └── i18n.ts                    # Odia/English labels, Rashis, Nakshatras & Odisha city presets
├── .env.example                       # Optional proxy configuration template
├── package.json                       # Scripts & Node >=22.6 requirement
└── README.md
```

## Run Locally

```bash
npm install
npm run dev      # Starts Express + Vite dev server on http://localhost:3000
npm run lint     # TypeScript type-check (tsc --noEmit)
npm run build    # Builds production frontend into dist/
NODE_ENV=production npm start   # Runs production server (Node 22.6+)
```

## Deploying from GitHub

You have **two deployment options**:

1. **Static Hosting (GitHub Pages, Cloudflare Pages, Netlify):**
   - Run `npm install && npm run build` and publish `dist/`.
   - **Swiss Ephemeris** launches by default and works **100% offline/in-browser** with full accuracy.
   - **NASA JPL** honestly displays **No NASA JPL data available** because static hosts do not run `/api/chart`.
2. **Full-Stack Node.js Hosting (Render, Railway, Fly.io, Google Cloud Run):**
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `NODE_ENV=production npm start` *(requires Node 22.6+; on Node 20 use `NODE_ENV=production npx tsx server.ts`)*
   - Enables both live **NASA JPL Horizons** (`/api/chart`) and **Compare** mode alongside static **Swiss Ephemeris**.
   - **Note:** Free/ephemeral containers reset `.cache/horizons-cache.json` on restarts; in-memory caching and Swiss Ephemeris continue working normally.

## Environment Variables (All Optional)

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Server port |
| `HORIZONS_USER_AGENT` | `PurbaBharatiyaLagnaChart/1.0 ...` | Contact `User-Agent` header sent to NASA JPL Horizons |
| `HORIZONS_TIMEOUT_MS` | `7500` | Per-body HTTP timeout (ms) |
| `HORIZONS_DELAY_MS` | `120` | Polite delay between sequential live JPL requests (ms) |
| `CACHE_DIR` | `./.cache` | Directory for `horizons-cache.json` disk cache |

## API Endpoints

```text
GET /api/health
GET /api/chart?date=2026-12-25&time=09:30:00&tz_offset_hours=5.5&lat=20.2961&lon=85.8245&ayanamsa=lahiri&include_nodes=true
GET /api/chart/stream?date=2026-12-25&time=09:30:00&tz_offset_hours=5.5&lat=20.2961&lon=85.8245&ayanamsa=lahiri&include_nodes=true
GET /api/swiss/chart?date=2026-12-25&time=09:30:00&tz_offset_hours=5.5&lat=20.2961&lon=85.8245&ayanamsa=lahiri&include_nodes=true
```

## Notes & Licensing

- **Rahu / Ketu:** In the **NASA JPL** window, JPL Horizons has no body ID for lunar nodes, so Mean and True nodes are calculated analytically via Jean Meeus (Ch. 47) and explicitly labeled. In the **Swiss Ephemeris** window, exact `SE_MEAN_NODE` and `SE_TRUE_NODE` are used.
- **Biraja Panjika Calibration:** Traditional Odia almanacs follow regional *Siddhanta* rules and sunrise conventions not standardized as one open formula. The **Biraja / Odia Panjika (Calibrated)** preset applies a transparent user-adjusted arcminute offset on top of Chitrapaksha Lahiri.
- **Licensing:** `swisseph-wasm` / Swiss Ephemeris is dual-licensed (**AGPL-3.0** for open-source/personal projects; a **Professional License** from Astrodienst AG is required for closed-source commercial redistribution).
