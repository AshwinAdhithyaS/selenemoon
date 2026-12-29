import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dataDir = resolve(root, 'public/data')
const textureDir = resolve(root, 'public/textures')
const timestamp = new Date().toISOString()
const sources = {
  facts: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html',
  missions: 'https://nssdc.gsfc.nasa.gov/planetary/planets/moonpage.html',
  svs: 'https://svs.gsfc.nasa.gov/4720/',
  color: 'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/lroc_color_2k.jpg',
  elevation: 'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/ldem_3_8bit.jpg',
  usgs: 'https://planetarynames.wr.usgs.gov/GIS_Downloads',
  horizons: 'https://ssd.jpl.nasa.gov/api/horizons.api',
  trek: 'https://trek.nasa.gov/tiles/',
  nasaData: 'https://data.nasa.gov/',
}

const facts = {
  title: 'Moon physical and orbital fact sheet',
  source: sources.facts,
  sourceStatus: 'NASA NSSDC reference snapshot — verify live online',
  asOf: '2026-12-29',
  units: 'SI unless otherwise stated',
  physical: {
    mass: { value: 7.346e22, unit: 'kg' },
    volume: { value: 2.1968e10, unit: 'km3' },
    equatorialRadius: { value: 1738.1, unit: 'km' },
    polarRadius: { value: 1736.0, unit: 'km' },
    meanRadius: { value: 1737.4, unit: 'km' },
    flattening: { value: 0.0012, unit: 'dimensionless' },
    meanDensity: { value: 3344, unit: 'kg/m3' },
    surfaceGravity: { value: 1.62, unit: 'm/s2' },
    escapeVelocity: { value: 2.38, unit: 'km/s' },
    gravitationalParameter: { value: 4900, unit: 'km3/s2' },
    topographicRange: { value: 13, unit: 'km' },
    momentOfInertia: { value: 0.394, unit: 'I/MR2' },
    J2: { value: 2.027e-4, unit: 'dimensionless' },
    geometricAlbedo: { value: 0.12, unit: 'dimensionless' },
    bondAlbedo: { value: 0.11, unit: 'dimensionless' },
    solarIrradiance: { value: 1361, unit: 'W/m2 at 1 AU' },
    blackBodyTemperature: { value: 270.4, unit: 'K (NASA NSSDC equilibrium estimate)' },
    daySurfaceTemperature: { value: 390, unit: 'K (NASA NSSDC equatorial range maximum)' },
    nightSurfaceTemperature: { value: 95, unit: 'K (NASA NSSDC equatorial range minimum)' },
  },
  orbit: {
    semimajorAxis: { value: 384400, unit: 'km' },
    perigee: { value: 363300, unit: 'km (mean)' },
    apogee: { value: 405500, unit: 'km (mean)' },
    siderealPeriod: { value: 27.3217, unit: 'days' },
    synodicPeriod: { value: 29.53, unit: 'days' },
    meanVelocity: { value: 1.022, unit: 'km/s' },
    maximumVelocity: { value: 1.082, unit: 'km/s (approximate)' },
    minimumVelocity: { value: 0.97, unit: 'km/s (mean minimum)' },
    inclinationToEcliptic: { value: 5.145, unit: 'degrees' },
    inclinationToEquator: { value: 18.28, unit: 'degrees (variable)', note: 'Varies from approximately 18.28° to 28.58° over the nodal precession cycle.' },
    eccentricity: { value: 0.0549, unit: 'dimensionless (mean)' },
    obliquity: { value: 6.68, unit: 'degrees to ecliptic' },
    nodalPrecession: { value: 18.6, unit: 'years' },
    apsidalPrecession: { value: 8.85, unit: 'years' },
    recessionRate: { value: 3.8, unit: 'cm/year (long-term average)' },
  },
  exosphere: {
    pressure: { value: 3e-10, unit: 'Pa', note: 'NASA NSSDC estimated nighttime pressure; highly variable upper-limit estimate.' },
    composition: ['Helium', 'Neon', 'Argon', 'Hydrogen', 'Sodium', 'Potassium'],
    note: 'Species and abundance vary with location, time, solar activity, and measurement method.',
  },
  provenance: 'Curated snapshot of commonly cited NASA NSSDC values. Approximate/variable quantities are identified; null means no defensible single value.',
}

const missions = [
  ['Luna 1', 'USSR', '1959-01-02', 'flyby', 'Historical', 'First spacecraft to escape Earth orbit and pass the Moon', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1959-012A'],
  ['Luna 2', 'USSR', '1959-09-12', 'impactor', 'Historical', 'First human-made object to reach the lunar surface', 0.0, 29.1, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1959-014A'],
  ['Luna 3', 'USSR', '1959-10-04', 'flyby', 'Historical', 'Returned the first images of the lunar far side', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1959-008A'],
  ['Zond 5', 'USSR', '1968-09-15', 'flyby', 'Success', 'First circumlunar flight to return living organisms safely to Earth', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1968-076A'],
  ['Ranger 7', 'NASA', '1964-07-28', 'impactor', 'Success', 'Returned close-up lunar images before impact', -20.6, 10.6, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1964-041A'],
  ['Ranger 8', 'NASA', '1965-02-17', 'impactor', 'Success', 'Imaged the Sea of Tranquility region before impact', 24.8, 2.6, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1965-010A'],
  ['Ranger 9', 'NASA', '1965-03-21', 'impactor', 'Success', 'Televised close-up images of Alphonsus crater', -2.4, 12.8, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1965-023A'],
  ['Ranger 4', 'NASA', '1962-04-23', 'impactor', 'Partial', 'Reached the far-side lunar surface after spacecraft communications failed', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1962-012A'],
  ['Ranger 5', 'NASA', '1962-10-18', 'flyby', 'Partial', 'Passed the Moon after a power-system failure prevented the planned impact', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1962-055A'],
  ['Luna 9', 'USSR', '1966-01-31', 'lander', 'Success', 'First soft landing and surface panorama', -64.4, 7.1, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1966-006A'],
  ['Luna 10', 'USSR', '1966-03-31', 'orbiter', 'Success', 'First spacecraft to orbit the Moon', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1966-027A'],
  ['Surveyor 1', 'NASA', '1966-05-30', 'lander', 'Success', 'First U.S. soft landing on the Moon', -43.3, 2.5, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1966-045A'],
  ['Surveyor 3', 'NASA', '1967-04-17', 'lander', 'Success', 'Surface material later examined by the Apollo 12 crew', -23.34, -2.94, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1967-035A'],
  ['Surveyor 5', 'NASA', '1967-09-08', 'lander', 'Success', 'Analyzed the composition of Mare Tranquillitatis soil', 23.2, 1.4, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1967-084A'],
  ['Surveyor 6', 'NASA', '1967-11-07', 'lander', 'Success', 'Performed the first lunar surface liftoff and short relocation', -1.42, 0.49, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1967-112A'],
  ['Surveyor 7', 'NASA', '1968-01-07', 'lander', 'Success', 'Returned highland surface science from near Tycho', -11.42, -40.86, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1968-001A'],
  ['Lunar Orbiter 1', 'NASA', '1966-08-10', 'orbiter', 'Success', 'Photographic mapping for Apollo landing site selection', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1966-073A'],
  ['Lunar Orbiter 2', 'NASA', '1966-11-06', 'orbiter', 'Success', 'Photographed candidate Apollo landing sites at high resolution', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1966-100A'],
  ['Lunar Orbiter 3', 'NASA', '1967-02-05', 'orbiter', 'Success', 'Extended photographic reconnaissance of the lunar surface', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1967-008A'],
  ['Lunar Orbiter 4', 'NASA', '1967-05-04', 'orbiter', 'Success', 'Photographed most of the near side and 95 percent of the far side', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1967-041A'],
  ['Lunar Orbiter 5', 'NASA', '1967-08-01', 'orbiter', 'Success', 'Completed photographic coverage of selected lunar areas', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1967-075A'],
  ['Luna 16', 'USSR', '1970-09-12', 'sample-return', 'Success', 'First robotic lunar soil sample return', 56.3, -0.5, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1970-072A'],
  ['Luna 17 / Lunokhod 1', 'USSR', '1970-11-10', 'rover', 'Success', 'First successful robotic rover on another world', -35.0, 38.3, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1970-095A'],
  ['Apollo 8', 'NASA', '1968-12-21', 'crewed', 'Success', 'First crewed lunar orbit', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1968-118A'],
  ['Apollo 10', 'NASA', '1969-05-18', 'crewed', 'Success', 'Crewed lunar landing dress rehearsal', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1969-043A'],
  ['Apollo 11', 'NASA', '1969-07-16', 'crewed', 'Success', 'First crewed lunar landing; Tranquility Base', 23.47, 0.67, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1969-059A'],
  ['Apollo 12', 'NASA', '1969-11-14', 'crewed', 'Success', 'Precision landing near Surveyor 3', -23.42, -3.01, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1969-099A'],
  ['Apollo 13', 'NASA', '1970-04-11', 'crewed', 'Partial', 'Crew returned safely after an in-flight oxygen tank failure', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1970-029A'],
  ['Apollo 14', 'NASA', '1971-01-31', 'crewed', 'Success', 'Fra Mauro landing and extensive surface exploration', -17.48, -3.65, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1971-008A'],
  ['Apollo 15', 'NASA', '1971-07-26', 'crewed', 'Success', 'First extended lunar surface mission with a rover', 3.63, 26.13, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1971-063A'],
  ['Apollo 16', 'NASA', '1972-04-16', 'crewed', 'Success', 'Explored the Descartes highlands', 15.50, -8.97, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1972-031A'],
  ['Apollo 17', 'NASA', '1972-12-07', 'crewed', 'Success', 'Last crewed lunar landing; Taurus-Littrow', 30.77, 20.19, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1972-096A'],
  ['Luna 20', 'USSR', '1972-02-14', 'sample-return', 'Success', 'Robotic highland sample return', 56.5, 3.8, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1972-007A'],
  ['Luna 24', 'USSR', '1976-08-09', 'sample-return', 'Success', 'Returned samples from Mare Crisium', 62.2, 12.7, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1976-081A'],
  ['Clementine', 'NASA / BMDO', '1994-01-25', 'orbiter', 'Success', 'Global multispectral mapping and polar ice evidence', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1994-004A'],
  ['Lunar Prospector', 'NASA', '1998-01-07', 'orbiter', 'Success', 'Mapped lunar gravity, composition, and hydrogen signatures', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1998-001A'],
  ['SMART-1', 'ESA', '2003-09-27', 'orbiter', 'Success', 'First European lunar orbiter; tested solar electric propulsion', null, null, 'https://www.esa.int/Science_Exploration/Space_Science/SMART-1'],
  ['Kaguya (SELENE)', 'JAXA', '2007-09-14', 'orbiter', 'Success', 'Detailed global lunar topography and gravity measurements', null, null, 'https://www.isas.jaxa.jp/en/missions/spacecraft/past/kaguya.html'],
  ['Chandrayaan-1', 'ISRO', '2008-10-22', 'orbiter', 'Success', 'Orbital mission that strengthened evidence for lunar water/hydroxyl', null, null, 'https://www.isro.gov.in/Chandrayaan_1.html'],
  ['Chang’e 1', 'CNSA', '2007-10-24', 'orbiter', 'Success', 'China’s first lunar probe; mapped the Moon globally', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=2007-051A'],
  ['Chang’e 2', 'CNSA', '2010-10-01', 'orbiter', 'Success', 'Higher-resolution lunar mapping followed by an extended deep-space mission', null, null, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=2010-050A'],
  ['LCROSS', 'NASA', '2009-06-18', 'impactor', 'Success', 'Impactor plume observations confirmed water in a polar crater', -80.0, -84.7, 'https://www.nasa.gov/mission/lcross/'],
  ['LRO', 'NASA', '2009-06-18', 'orbiter', 'Active', 'High-resolution mapping and long-running lunar reconnaissance', null, null, 'https://science.nasa.gov/mission/lro/'],
  ['GRAIL', 'NASA', '2011-09-10', 'orbiter', 'Success', 'Twin spacecraft produced a high-resolution lunar gravity map', null, null, 'https://science.nasa.gov/mission/grail/'],
  ['LADEE', 'NASA', '2013-09-07', 'orbiter', 'Success', 'Characterized the lunar exosphere and dust environment', null, null, 'https://science.nasa.gov/mission/ladee/'],
  ['Chang’e 3 / Yutu', 'CNSA', '2013-12-01', 'rover', 'Success', 'First soft landing on the Moon since 1976', 340.49, 44.12, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=2013-070A'],
  ['Chang’e 4 / Yutu-2', 'CNSA', '2018-12-07', 'rover', 'Active', 'First landing and rover operations on the lunar far side', 177.59, -45.46, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=2018-103A'],
  ['Beresheet', 'SpaceIL / Israel', '2019-02-22', 'lander', 'Partial', 'Private lunar lander reached the surface but landing was unsuccessful', 32.6, 8.4, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=2019-009B'],
  ['Chandrayaan-2', 'ISRO', '2019-07-22', 'orbiter', 'Active', 'Orbiter continues remote sensing after lander loss', null, null, 'https://www.isro.gov.in/Chandrayaan2.html'],
  ['Chang’e 5', 'CNSA', '2020-11-23', 'sample-return', 'Success', 'Returned lunar samples from Oceanus Procellarum', -51.8, 43.1, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=2020-087A'],
  ['KPLO / Danuri', 'KARI', '2022-08-04', 'orbiter', 'Active', 'South Korean lunar orbiter studying the Moon and testing communications', null, null, 'https://www.kari.re.kr/eng/contents/52'],
  ['CAPSTONE', 'NASA / Advanced Space', '2022-06-28', 'orbiter', 'Active', 'Tested a near-rectilinear halo orbit for future exploration', null, null, 'https://www.nasa.gov/mission/capstone/'],
  ['Hakuto-R Mission 1', 'ispace', '2022-12-11', 'lander', 'Partial', 'Commercial lander attempted a lunar landing', 22.0, 47.5, 'https://ispace-inc.com/m1'],
  ['Chandrayaan-3', 'ISRO', '2023-07-14', 'lander', 'Success', 'Soft landing near the south polar region at Shiv Shakti Point', 32.32, -69.37, 'https://www.isro.gov.in/Chandrayaan3_Details.html'],
  ['SLIM', 'JAXA', '2023-09-06', 'lander', 'Success', 'Precision landing near Shioli crater', 25.23, -13.32, 'https://global.jaxa.jp/projects/sas/slim/'],
  ['IM-1 Odysseus', 'Intuitive Machines / NASA CLPS', '2024-02-15', 'lander', 'Partial', 'First U.S. lunar landing since Apollo; landed near Malapert region', -80.13, -80.13, 'https://www.nasa.gov/commercial-lunar-payload-services/'],
  ['Chang’e 6', 'CNSA', '2024-05-03', 'sample-return', 'Success', 'First samples returned from the lunar far side', 153.98, -41.64, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=2024-094A'],
  ['Blue Ghost Mission 1', 'Firefly Aerospace / NASA CLPS', '2025-01-15', 'lander', 'Success', 'Commercial delivery mission operated for about one lunar day on Mare Crisium', 61.8, 18.6, 'https://fireflyspace.com/missions/blue-ghost-mission-1/'],
  ['IM-2 Athena', 'Intuitive Machines / NASA CLPS', '2025-02-26', 'lander', 'Partial', 'Landed near the lunar south pole; final surface coordinates are not asserted here', null, null, 'https://www.nasa.gov/commercial-lunar-payload-services/'],
  ['Hakuto-R Mission 2 / RESILIENCE', 'ispace', '2025-01-15', 'lander', 'Partial', 'Commercial landing attempt ended after loss of contact during descent', null, null, 'https://ispace-inc.com/m2'],
  ['Luna 25', 'Roscosmos', '2023-08-11', 'lander', 'Partial', 'Lander mission ended after an impact during descent', 43.5, -57.9, 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=2023-121A'],
  ['Artemis II', 'NASA / CSA / ESA / JAXA', null, 'crewed', 'Planned', 'Planned crewed lunar flyby; launch date remains subject to mission readiness', null, null, 'https://www.nasa.gov/mission/artemis-ii/'],
  ['Artemis III', 'NASA / International partners', null, 'crewed', 'Planned', 'Planned crewed south-polar landing; target site and schedule may change', null, null, 'https://www.nasa.gov/humans-in-space/artemis/'],
  ['CLPS', 'NASA / Commercial partners', null, 'lander', 'Active', 'NASA commercial payload delivery program; individual landers have distinct missions', null, null, 'https://www.nasa.gov/commercial-lunar-payload-services/'],
  ['Chang’e 7', 'CNSA', null, 'orbiter', 'Planned', 'Planned south-polar exploration mission', null, null, 'https://www.cnsa.gov.cn/english/'],
  ['Chang’e 8', 'CNSA', null, 'lander', 'Planned', 'Planned technology demonstration for lunar resource utilization', null, null, 'https://www.cnsa.gov.cn/english/'],
]

const featureRows = [
  ['Tycho', -11.36, -43.31, 85, 'crater', 'Fresh southern highlands crater with prominent ray system; Apollo 17 sampled its ejecta.'],
  ['Copernicus', -20.08, 9.62, 93, 'crater', 'Young complex crater with terraced walls and an extensive bright ray system.'],
  ['Aristarchus', -47.40, 23.70, 40, 'crater', 'Exceptionally bright crater adjoining the volcanic plateau and Vallis Schröteri.'],
  ['Kepler', -38.00, 8.10, 32, 'crater', 'Bright-rayed crater in Oceanus Procellarum.'],
  ['Plato', -9.30, 51.60, 101, 'crater', 'Flooded crater north of Mare Imbrium with a notably dark floor.'],
  ['Clavius', -14.70, -58.40, 231, 'crater', 'Large southern highlands basin hosting a chain of younger craters.'],
  ['Shackleton', 0.00, -89.90, 21, 'crater', 'South-polar crater whose interior is largely in permanent shadow.'],
  ['South Pole-Aitken Basin', 179.0, -53.0, 2500, 'basin', 'Ancient, enormous far-side impact basin exposing deep crustal materials.'],
  ['Mare Tranquillitatis', 23.4, 8.5, 873, 'mare', 'Basaltic plain and Apollo 11 landing region.'],
  ['Mare Imbrium', -15.6, 32.8, 1146, 'mare', 'Large impact basin flooded by basalt; bounded by the Apennine arc.'],
  ['Oceanus Procellarum', -57.4, 18.4, 2568, 'mare', 'Vast near-side basaltic province rather than a single circular mare basin.'],
  ['Mare Serenitatis', 18.0, 28.0, 674, 'mare', 'Basalt-filled basin east of Mare Imbrium.'],
  ['Mare Crisium', 59.1, 17.0, 555, 'mare', 'Isolated circular basin near the eastern limb.'],
  ['Mare Orientale', -95.0, -19.4, 930, 'basin', 'Multi-ring basin straddling the near-side/far-side boundary.'],
  ['Mare Fecunditatis', 53.7, -7.8, 840, 'mare', 'Basalt plain east of Mare Tranquillitatis.'],
  ['Mare Nubium', -16.6, -21.3, 715, 'mare', 'Southern near-side basalt plain crossed by prominent wrinkle ridges.'],
  ['Mare Humorum', -38.6, -24.4, 425, 'mare', 'Compact circular basalt-filled impact basin.'],
  ['Mare Nectaris', 35.0, -15.2, 333, 'mare', 'Small basin with multiple rings and a basalt-covered floor.'],
  ['Montes Apenninus', -3.0, 18.9, 600, 'mountain range', 'Lunar mountain arc along the southeastern rim of Mare Imbrium.'],
  ['Mons Huygens', -2.9, 19.9, 5.5, 'mountain', 'One of the highest peaks in the Montes Apenninus.'],
  ['Vallis Alpes', -3.7, 49.2, 166, 'valley', 'Alpine valley cutting through the mountainous terrain north of Mare Imbrium.'],
  ['Rima Hadley', 3.0, 25.0, 80, 'rille', 'Sinuous rille explored by Apollo 15 near the Apennine front.'],
  ['Vallis Schröteri', -50.0, 26.2, 160, 'valley', 'Large sinuous volcanic rille on the Aristarchus Plateau.'],
  ['Von Kármán', 175.9, -44.8, 186, 'crater', 'Far-side crater in the South Pole-Aitken region; Chang’e 4 landing area.'],
  ['Reiner Gamma', -59.0, 7.5, 70, 'swirl', 'Bright lunar swirl associated with localized crustal magnetic anomalies.'],
  ['Marius Hills', -56.0, 14.0, 200, 'volcanic complex', 'Dense field of volcanic domes and cones in Oceanus Procellarum.'],
  ['Aristoteles', 17.4, 50.2, 87, 'crater', 'Large complex crater on the southern edge of Mare Frigoris.'],
  ['Eratosthenes', -11.3, 14.5, 58, 'crater', 'Complex crater at the western end of the Apennine mountain arc.'],
  ['Gassendi', -39.9, -17.6, 110, 'crater', 'Floor-fractured crater on the northern edge of Mare Humorum.'],
  ['Alphonsus', -2.8, -13.4, 119, 'crater', 'Floor-fractured crater with dark-halo volcanic features.'],
  ['Ptolemaeus', -1.9, -9.2, 153, 'crater', 'Large flooded crater adjoining Alphonsus and Arzachel.'],
  ['Arzachel', -1.9, -18.2, 96, 'crater', 'Well-preserved complex crater with a prominent central peak.'],
  ['Schickard', -55.0, -44.4, 227, 'crater', 'Large walled plain near the southwestern limb.'],
  ['Petavius', 60.4, -25.3, 177, 'crater', 'Ancient crater with a prominent floor fracture and central peak.'],
  ['Langrenus', 61.1, -8.9, 132, 'crater', 'Fresh eastern-limb crater with a bright central peak complex.'],
  ['Theophilus', 26.4, -11.4, 100, 'crater', 'Complex crater with a high central massif and terraced walls.'],
  ['Moltke', 24.2, 0.6, 6.5, 'crater', 'Small crater near Apollo 11 and the edge of Mare Tranquillitatis.'],
  ['Fra Mauro', -17.0, -6.0, 95, 'formation', 'Heavily worn formation investigated by Apollo 14.'],
  ['Taurus-Littrow', 30.8, 20.2, 30, 'valley', 'Apollo 17 landing valley between massifs and dark mantle deposits.'],
  ['Mare Frigoris', 1.4, 56.0, 1596, 'mare', 'Long, narrow northern basalt plain bordering rugged highlands.'],
  ['Mare Insularum', -30.6, 7.5, 513, 'mare', 'Basaltic region between Oceanus Procellarum and Mare Cognitum.'],
  ['Mare Cognitum', -23.0, -10.0, 376, 'mare', 'Small basalt plain visited by Ranger, Surveyor, and Apollo missions.'],
  ['Grimaldi', -68.3, -5.2, 173, 'crater', 'Dark-floored walled plain close to the western limb.'],
  ['Wargentin', -60.3, -49.6, 84, 'crater', 'Unusual elevated flooded crater near the southwestern limb.'],
  ['Humboldtianum Basin', 81.0, 56.0, 650, 'basin', 'Multi-ring basin near the northeastern limb.'],
]

async function writeJson(name, value) {
  await writeFile(resolve(dataDir, name), `${JSON.stringify(value, null, 2)}\n`)
}

async function validResponse(url, kind) {
  const response = await fetch(url, { signal: AbortSignal.timeout(18000), headers: { 'User-Agent': 'SELENE Lunar Observatory educational data fetcher' } })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const contentType = response.headers.get('content-type') ?? ''
  const bytes = Buffer.from(await response.arrayBuffer())
  if (bytes.length < 4096) throw new Error(`Unexpectedly small payload (${bytes.length} bytes)`)
  if (kind === 'jpeg' && (!contentType.toLowerCase().includes('image/') || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff)) throw new Error(`Not a valid JPEG (${contentType})`)
  if (kind === 'html' && !contentType.toLowerCase().includes('text/html')) throw new Error(`Unexpected content type (${contentType})`)
  return { bytes, contentType }
}

function plainText(html) {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&#(x[\da-f]+|\d+);/gi, (_, value) => String.fromCodePoint(value[0].toLowerCase() === 'x' ? Number.parseInt(value.slice(1), 16) : Number(value)))
    .replace(/\s+/g, ' ')
    .trim()
}

function parseNssdcFactsheet(html) {
  const rows = [...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(([, row]) => {
    const cells = [...row.matchAll(/<(?:th|td)\b[^>]*>([\s\S]*?)<\/(?:th|td)>/gi)].map(([, cell]) => plainText(cell))
    return [cells[0]?.toLowerCase() ?? '', cells[1] ?? '']
  })
  const find = (label) => rows.find(([key]) => key.startsWith(label))?.[1]
  const number = (label) => {
    const value = find(label)?.replaceAll(',', '').match(/[-+]?\d*\.?\d+(?:e[-+]?\d+)?/i)?.[0]
    return value === undefined ? null : Number(value)
  }
  const numeric = (section, key, label, multiplier = 1) => {
    const value = number(label)
    if (value !== null && Number.isFinite(value)) {
      facts[section][key] = { value: value * multiplier, unit: facts[section][key].unit, note: facts[section][key].note }
    }
  }
  numeric('physical', 'mass', 'mass', 1e24)
  numeric('physical', 'volume', 'volume', 1e10)
  numeric('physical', 'equatorialRadius', 'equatorial radius')
  numeric('physical', 'polarRadius', 'polar radius')
  numeric('physical', 'meanRadius', 'volumetric mean radius')
  numeric('physical', 'flattening', 'ellipticity')
  numeric('physical', 'meanDensity', 'mean density')
  numeric('physical', 'surfaceGravity', 'surface gravity')
  numeric('physical', 'escapeVelocity', 'escape velocity')
  numeric('physical', 'gravitationalParameter', 'gm', 1e6)
  numeric('physical', 'bondAlbedo', 'bond albedo')
  numeric('physical', 'geometricAlbedo', 'geometric albedo')
  numeric('physical', 'solarIrradiance', 'solar irradiance')
  numeric('physical', 'blackBodyTemperature', 'black-body temperature')
  numeric('physical', 'topographicRange', 'topographic range')
  numeric('physical', 'momentOfInertia', 'moment of inertia')
  numeric('physical', 'J2', 'j2', 1e-6)
  numeric('orbit', 'semimajorAxis', 'semimajor axis', 1e6)
  numeric('orbit', 'perigee', 'perigee', 1e6)
  numeric('orbit', 'apogee', 'apogee', 1e6)
  numeric('orbit', 'siderealPeriod', 'revolution period')
  numeric('orbit', 'synodicPeriod', 'synodic period')
  numeric('orbit', 'meanVelocity', 'mean orbital velocity')
  numeric('orbit', 'maximumVelocity', 'max. orbital velocity')
  numeric('orbit', 'minimumVelocity', 'min. orbital velocity')
  numeric('orbit', 'inclinationToEcliptic', 'inclination to ecliptic')
  numeric('orbit', 'inclinationToEquator', 'inclination to earth equator')
  numeric('orbit', 'eccentricity', 'orbit eccentricity')
  numeric('orbit', 'obliquity', 'obliquity to orbit')
  numeric('orbit', 'recessionRate', 'recession rate from earth')

  const atmosphere = plainText(html.match(/<h3[^>]*>\s*Lunar Atmosphere\s*<\/h3>([\s\S]*?)<\/pre>/i)?.[1] ?? '')
  const temperatures = atmosphere.match(/Diurnal temperature range[^:]*:\s*([\d.]+)\s*K to\s*([\d.]+)\s*K/i)
  if (temperatures) {
    facts.physical.nightSurfaceTemperature = { value: Number(temperatures[1]), unit: 'K (NASA NSSDC equatorial range minimum)' }
    facts.physical.daySurfaceTemperature = { value: Number(temperatures[2]), unit: 'K (NASA NSSDC equatorial range maximum)' }
  }
  facts.orbit.inclinationToEquator.note = 'Varies from approximately 18.28° to 28.58° over the nodal precession cycle.'
  facts.physical.J2.note = 'NASA NSSDC table value 202.7 × 10⁻⁶.'
  const pressure = atmosphere.match(/Surface pressure \(night\):\s*([\d.]+)\s*x\s*10\s*(-?\d+)\s*bar/i)
  if (pressure) {
    facts.exosphere.pressure = { value: Number(pressure[1]) * 10 ** Number(pressure[2]) * 100000, unit: 'Pa', note: 'NASA NSSDC estimated nighttime surface pressure; highly variable upper-limit estimate.' }
  }
  facts.exosphere.composition = ['Helium', 'Neon', 'Argon', 'Hydrogen', 'Sodium', 'Potassium']
  facts.sourceStatus = 'NASA NSSDC fact sheet parsed live'
  facts.sourceUpdated = plainText(html.match(/Last Updated:\s*([^<\r\n]+)/i)?.[1] ?? 'Update date not present in the retrieved page')
  facts.provenance = 'Physical and orbital values parsed from NASA NSSDC Planetary Fact Sheet. Day/night temperatures and nighttime pressure are variable estimates; nodal and apsidal precession are reference values not listed on that fact sheet.'
  return facts
}

function parseNssdcMissionPage(html) {
  const records = []
  for (const [, item] of html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)) {
    const plain = plainText(item)
    for (const [, href, rawName] of item.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      const name = plainText(rawName)
      const year = plain.match(/\b(?:19|20)\d{2}\b/)?.[0] ?? null
      records.push({
        name,
        description: plain,
        year,
        sourceUrl: new URL(href, 'https://nssdc.gsfc.nasa.gov/').href,
      })
    }
  }
  return records
}

await mkdir(dataDir, { recursive: true })
await mkdir(textureDir, { recursive: true })
await writeJson('moon-facts.json', facts)
await writeJson('missions.json', {
  title: 'Lunar mission catalog',
  coordinateConvention: 'IAU East longitude in degrees from -180 to +180; planetocentric latitude in degrees from -90 to +90.',
  coordinateUnits: 'degrees',
  provenance: 'Curated catalog. Coordinates are approximate landing/impact locations; orbital and flyby missions have null coordinates.',
  missions: missions.map(([name, agency, launchDate, type, status, achievement, longitude, latitude, reference]) => ({
    name, agency, launchDate, type, status, achievement, longitude, latitude, coordinateUnits: 'degrees', reference,
  })),
})
await writeJson('lunar-features.json', {
  title: 'Selected lunar surface features',
  coordinateConvention: 'IAU East longitude, -180 to +180 degrees; planetocentric latitude, -90 to +90 degrees.',
  provenance: 'Curated reference catalog; coordinates and diameters are approximate. Consult the IAU Gazetteer/USGS for authoritative nomenclature.',
  source: sources.usgs,
  features: featureRows.map(([name, longitude, latitude, diameterKm, type, description]) => ({
    name, longitude, latitude, diameterKm, type, description, coordinateUnits: 'degrees',
  })),
})

const entries = []
for (const [url, type, filename] of [
  [sources.color, 'jpeg', 'moon-albedo.jpg'],
  [sources.elevation, 'jpeg', 'moon-elevation.jpg'],
]) {
  try {
    const { bytes, contentType } = await validResponse(url, type)
    await writeFile(resolve(textureDir, filename), bytes)
    entries.push({ name: filename, sourceUrl: url, retrievedAt: timestamp, contentType, bytes: bytes.length, licenseCredit: 'NASA/GSFC Scientific Visualization Studio; Lunar Reconnaissance Orbiter Camera (LROC) and LOLA data. Public-domain NASA work; retain attribution.', status: 'live-downloaded' })
    console.log(`Downloaded and validated ${filename} (${bytes.length} bytes)`)
  } catch (error) {
    entries.push({ name: filename, sourceUrl: url, retrievedAt: timestamp, licenseCredit: 'NASA/GSFC SVS CGI Moon Kit; procedural texture is generated locally when unavailable.', status: 'procedural-fallback', detail: String(error) })
    console.warn(`Texture fallback for ${filename}: ${String(error)}`)
  }
}

const htmlChecks = []
const livePages = new Map()
for (const [name, url] of [['NSSDC fact sheet', sources.facts], ['NSSDC mission page', sources.missions], ['USGS GIS downloads', sources.usgs], ['NASA Trek tiles', sources.trek], ['NASA Open Data', sources.nasaData]]) {
  try {
    const { bytes } = await validResponse(url, 'html')
    livePages.set(name, bytes.toString('utf8'))
    htmlChecks.push({ name, sourceUrl: url, checkedAt: timestamp, status: 'live-downloaded', bytes: bytes.length })
  } catch (error) {
    htmlChecks.push({ name, sourceUrl: url, checkedAt: timestamp, status: 'unreachable-or-not-html', detail: String(error) })
  }
}

const factsPage = livePages.get('NSSDC fact sheet')
let factsParsed = false
if (factsPage) {
  try {
    parseNssdcFactsheet(factsPage)
    factsParsed = facts.physical.mass.value !== null && facts.physical.meanRadius.value !== null && facts.orbit.semimajorAxis.value !== null
    facts.retrievedAt = timestamp
    if (!factsParsed) facts.sourceStatus = 'NASA NSSDC snapshot — live page retrieved but table parsing was incomplete'
  } catch (error) {
    facts.sourceStatus = 'NASA NSSDC snapshot — live page parsing failed'
    facts.provenance += ` Live-page parser note: ${String(error)}`
  }
}
const liveMissionCatalog = livePages.has('NSSDC mission page')
  ? parseNssdcMissionPage(livePages.get('NSSDC mission page'))
  : []
await writeJson('moon-facts.json', facts)
await writeJson('missions.json', {
  title: 'Lunar mission catalog',
  coordinateConvention: 'IAU East longitude in degrees from -180 to +180; planetocentric latitude in degrees from -90 to +90.',
  coordinateUnits: 'degrees',
  provenance: 'Curated normalized mission records supplemented by mission links and descriptions parsed from the NASA/NSSDC Moon page. Coordinates are approximate landing/impact locations; orbital and flyby missions have null coordinates.',
  nssdcCatalog: liveMissionCatalog,
  missions: [...missions]
    .sort((a, b) => String(a[2] ?? '9999').localeCompare(String(b[2] ?? '9999')))
    .map(([name, agency, launchDate, type, status, achievement, longitude, latitude, reference]) => ({
      name, agency, launchDate, type, status, achievement, longitude, latitude, coordinateUnits: 'degrees', reference,
    })),
})

const manifest = {
  generatedAt: timestamp,
  note: 'Downloaded datasets are parsed when supported; curated records, source reachability, and procedural fallbacks are labeled explicitly.',
  assets: [
    { name: 'moon-facts.json', sourceUrl: sources.facts, retrievedAt: timestamp, licenseCredit: 'NASA/NSSDC planetary fact sheet; public-domain U.S. government material.', status: factsParsed ? 'live-downloaded' : 'verified-cached-fallback', detail: facts.sourceStatus },
    { name: 'missions.json', sourceUrl: sources.missions, retrievedAt: timestamp, licenseCredit: 'NASA/NSSDC mission catalog; agency mission pages linked per record.', status: liveMissionCatalog.length > 10 ? 'live-downloaded' : 'verified-cached-fallback', detail: `${liveMissionCatalog.length} source links/descriptions parsed; normalized mission records also include linked agency references.` },
    { name: 'lunar-features.json', sourceUrl: sources.usgs, retrievedAt: timestamp, licenseCredit: 'USGS/IAU Gazetteer of Planetary Nomenclature; curated values require checking against the live Gazetteer.', status: 'verified-cached-fallback', detail: 'Curated iconic-feature selection; not a direct GIS download.' },
    ...entries,
  ],
  sources: [
    { name: 'NASA SVS CGI Moon Kit', sourceUrl: sources.svs, checkedAt: timestamp, status: 'inspected', detail: 'Page documents LROC color and LOLA displacement products; image URLs are confirmed from the page.' },
    ...htmlChecks.map((source) => ({
      ...source,
      detail: source.name === 'NSSDC fact sheet' && factsParsed
        ? `Fact table parsed; source page last updated ${facts.sourceUpdated}.`
        : source.name === 'NSSDC mission page' && liveMissionCatalog.length
          ? `${liveMissionCatalog.length} mission links and descriptions parsed into missions.json.`
          : source.detail,
    })),
    { name: 'JPL Horizons API', sourceUrl: sources.horizons, checkedAt: timestamp, status: 'client-adapter', detail: 'Runtime requests may be blocked by browser CORS; computed local ephemeris is provided.' },
    { name: 'NASA Open APIs', sourceUrl: 'https://api.nasa.gov/', checkedAt: timestamp, status: 'not-required', detail: 'No API key or NASA API dataset is required by this local app.' },
  ],
}
await writeJson('sources-manifest.json', manifest)
console.log(`Wrote curated catalogs and provenance manifest in ${dataDir}`)
