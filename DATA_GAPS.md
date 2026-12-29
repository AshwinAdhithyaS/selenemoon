# Data gaps and caveats

Last generated: 2026-12-29 UTC. Per-request source status is in `public/data/sources-manifest.json`.

## Retrieved and validated

- NASA/GSFC SVS CGI Moon Kit documents a 2K LROC color JPEG and a browser-safe grayscale LOLA displacement JPEG. Both were retrieved with HTTP 200, image content types, nontrivial byte counts, and JPEG signature checks.
- NASA/NSSDC's Moon fact sheet was retrieved and parsed. The page labels its latest update as 11 January 2024. It reports mean perigee/apogee for the fact table and separately describes a wider time-varying Earth–Moon range; the live Horizons adapter supplies current distance when available.
- NASA/NSSDC's Moon page was retrieved; 102 page links/descriptions were extracted into `missions.json`. The separate normalized mission list is curated and includes additional agency sources and coordinates.
- NASA's data.nasa.gov home page was reachable, but no supplemental seismic/Apollo dataset was needed or incorporated.

## Unavailable or intentionally not inferred

- The USGS GIS download endpoint (`planetarynames.wr.usgs.gov/GIS_Downloads`) failed from the data-fetch runtime. `lunar-features.json` is a curated 45-feature fallback with approximate coordinates and diameters, not a purported USGS GIS parse. Check authoritative feature coordinates and nomenclature against the linked IAU Gazetteer before scientific reuse.
- NASA Trek's tile endpoint returned only a 608-byte payload, below the fetcher's minimum verifiable HTML size. No tile URL was inferred or embedded.
- NASA's color/elevation page provides an 8-bit browser-compatible LOLA displacement JPEG, not a 16-bit elevation texture. The real map is used as a visual displacement companion; it is not a precision terrain dataset.
- A source page's existence does not imply its data are complete. Mission coordinates are null for orbital/flyby records and for future or unconfirmed landing sites. Other approximate landing positions and diameters are identified as curated in the JSON.
- The lunar exosphere's composition and pressure are spatially/temporally variable. NSSDC's nighttime surface pressure is an estimated upper-limit value, not a global atmospheric measurement.
- JPL Horizons can be unavailable from a browser due to network policy, timeout, or CORS. Runtime falls back to local Meeus-style lunar periodic terms; the UI labels the source. Local libration values are computed, including when Horizons supplies state vectors.
- Interior shell thicknesses, thermal/gravity overlays, eclipse illustration, and formation storyboard are educational models, not operational or high-resolution scientific products.

## Fallback behavior

- Valid NASA textures are loaded locally from `public/textures/`. A texture failure triggers a seeded seamless 2K CanvasTexture generator for albedo-like color, relief, normal, and roughness.
- Live fact and mission pages that fail retrieval use the labeled snapshot/curated datasets. Every generated asset records `live-downloaded`, `verified-cached-fallback`, or `procedural-fallback` status plus attribution in the manifest.
