# SELENE — 3D Lunar Observatory

An interactive browser-based lunar science exhibit built with React, Three.js, React Three Fiber, and provenance-tagged datasets. The scene uses NASA's LROC color mosaic and LOLA elevation JPEGs when available, with a seeded procedural material fallback.

## Observatory modules

- **Lunar atlas** — real lunar color and elevation textures, schematic elevation/thermal/gravity/polar overlays, selectable surface features, search, and geodesic grid.
- **Deep interior** — adjustable cutaway with crust, silicate mantle, partial-melt zone, and inner/outer core; trigger a labeled educational moonquake wave.
- **Orbital mechanics** — current phase and illumination, a time scrubber, inclined orbit, node markers, eclipse-shadow geometry, libration, and tidal-vector toggles.
- **Mission archive** — chronological mission ring plus searchable/filterable cross-agency records with surface markers where coordinates are known.
- **Physics laboratory** — adjustable-gravity projectile calculations, Earth–Moon laser round-trip timing, and a six-stage giant-impact storyboard.
- **Field notes** — searchable encyclopedia, NASA/NSSDC fact sheet, mission and feature records, and a source-transparency panel.

Metric/imperial display, reduced-motion/readable mode, quality tiers, Earthshine, geodesic grid, renderer statistics, and a home-camera control are in **Settings**. The layout adapts to narrow screens; records remain readable if WebGL is unavailable.

### Screenshot checklist

- [ ] Desktop atlas at 1440 × 900 with Natural Color selected.
- [ ] Desktop South Pole PSR view and selected feature details.
- [ ] Deep-interior cutaway during a simulated moonquake.
- [ ] Orbital eclipse preset with the 5.145° inclination and nodes visible.
- [ ] Mission archive with a surface-site marker and source link.
- [ ] Laser-ranging readout at perigee and apogee.
- [ ] Field Notes source-transparency panel.
- [ ] Mobile atlas and one expanded module at 390 × 844.

Screenshots are not bundled; capture them from the running local preview or deployed site.

## Data sources and credits

- **NASA/NSSDC Moon Fact Sheet:** <https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html>. `fetch-data` parses its physical and orbital table. The retrieved page identifies its latest update as 11 January 2024. Precession periods not listed there are identified as reference values in the JSON provenance.
- **NASA/NSSDC Moon page:** <https://nssdc.gsfc.nasa.gov/planetary/planets/moonpage.html>. The script parses linked mission entries; normalized records in `public/data/missions.json` add coordinate conventions, status, type, achievements, and agency links.
- **NASA/GSFC Scientific Visualization Studio, CGI Moon Kit:** <https://svs.gsfc.nasa.gov/4720/>. The 2K LROC color image and browser-compatible LOLA grayscale displacement image are confirmed from the page. Credits: NASA/GSFC SVS, LROC/WAC, and LOLA; public-domain NASA work. The image maps are rendering products; use instrument source data for scientific analysis.
- **USGS/IAU Gazetteer of Planetary Nomenclature:** <https://planetarynames.wr.usgs.gov/GIS_Downloads>. The GIS download endpoint was not retrievable during data generation. The 45-feature fallback catalog is curated, with approximate coordinates/diameters and a direct Gazetteer reference; it is not represented as a parsed GIS export.
- **JPL Horizons API:** <https://ssd.jpl.nasa.gov/api/horizons.api>. When browser access permits, the client queries Moon and Sun state vectors for geocentric distance, velocity, phase angle, and illumination. Local Meeus-style periodic terms calculate phase and optical libration fallback.
- **NASA Trek tiles:** <https://trek.nasa.gov/tiles/>. No tile URL is used unless its metadata is independently confirmed; the fetch check rejected the small response as unverified.
- **NASA Open Data:** <https://data.nasa.gov/> and <https://api.nasa.gov/>. The public data portal was reachable; no API key or supplemental data endpoint is required.

Every fetch result, timestamp, source URL, content type/byte count where relevant, and source credit is recorded in `public/data/sources-manifest.json`. Read `DATA_GAPS.md` for current coverage notes. The local astronomical model, educational thermal/gravity maps, interior structure, and impact storyboard are explicitly schematic.

## Local development

Requires Node.js 20+ and npm.

```sh
npm install
npm run fetch-data
npm run dev
npm run build
npm run preview
```

`npm run fetch-data` refreshes validated NASA images, attempts to parse current NSSDC pages, records unreachable sources without aborting, and emits the mission, fact, feature, and provenance JSON files. If image download is unavailable, the browser generates seamless procedural color, height, normal, and roughness maps.

## Deployment

### GitHub Pages

1. Push the project to a GitHub repository with a `main` branch.
2. In **Settings → Pages**, choose **GitHub Actions** as the build and deployment source.
3. Push to `main` (or run **Deploy SELENE to GitHub Pages** from Actions). The workflow builds and publishes `dist/`; the relative asset base supports repository subpaths.

### Vercel

1. Import the Git repository into Vercel.
2. Keep the framework preset as **Vite**; use `npm run build` and `dist` if prompted.
3. Deploy. The default `./` base works at the domain root; set `VITE_BASE_PATH` before building to use a custom path.

### Netlify

1. Add a new site from the Git repository.
2. Set the build command to `npm run build` and the publish directory to `dist`.
3. Deploy. The default relative asset base works on the Netlify site URL; set `VITE_BASE_PATH` before building if hosting under a subpath.

## Implementation notes

- Tailwind CSS v4 is integrated with `@tailwindcss/vite`; custom glass-console styles live in `src/App.css`.
- Three.js is pinned to 0.187.0 to remain within the installed `postprocessing` peer range.
- The default quality tier caps device pixel ratio at 1.5; Performance uses 1 and Ultra caps at 2.
- The WebGL canvas has an error boundary and context-loss recovery message. Readable/reduced-motion mode keeps records accessible.
- `VITE_BASE_PATH` configures the Vite public base. The default relative base supports GitHub Pages project paths and root deployments.
- Set `VITE_JPL_LIVE=true` only when deploying behind a same-origin or CORS-enabled JPL Horizons proxy. Static deployments use the labeled local Meeus ephemeris by default to avoid browser CORS failures.
