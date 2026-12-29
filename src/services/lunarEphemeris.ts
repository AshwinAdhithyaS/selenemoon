export type LunarEphemeris = {
  source: 'Live JPL Horizons' | 'Computed Local Ephemeris'
  distanceKm: number
  velocityKms: number
  illumination: number
  phase: string
  phaseAngleDegrees: number
  ageDays: number
  librationLongitude: number
  librationLatitude: number
  phaseSource: 'Local Meeus' | 'JPL Horizons vectors'
  librationSource: 'Local Meeus'
  updatedAt: string
}

const SYNODIC_DAYS = 29.530589
const SEMIMAJOR_KM = 384400

type PeriodicTerm = readonly [number, number, number, number, number]

const longitudeTerms: PeriodicTerm[] = [
  [0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618],
  [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332], [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066],
  [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720],
  [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528], [0, 0, 1, -2, 10980],
  [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034], [4, 0, -2, 0, 8548], [2, 1, -1, 0, -7888],
  [2, 1, 0, 0, -6766], [1, 0, -1, 0, -5163], [1, 1, 0, 0, 4987], [2, -1, 1, 0, 4036],
  [2, 0, 2, 0, 3994], [4, 0, 0, 0, 3861], [2, 0, -3, 0, 3665], [0, 1, -2, 0, -2689],
  [2, 0, -1, 2, -2602], [2, -1, -2, 0, 2390], [1, 0, 1, 0, -2348], [2, -2, 0, 0, 2236],
  [0, 1, 2, 0, -2120], [0, 2, 0, 0, -2069], [2, -2, -1, 0, 2048], [2, 0, 1, -2, -1773],
  [2, 0, 0, 2, -1595], [4, -1, -1, 0, 1215], [0, 0, 2, 2, -1110], [3, 0, -1, 0, -892],
]

const latitudeTerms: PeriodicTerm[] = [
  [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237],
  [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198],
  [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324],
  [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359], [2, -1, -1, 1, 2463], [2, -1, 0, 1, 2211],
  [2, -1, -1, -1, 2065], [0, 1, -1, -1, -1870], [4, 0, -1, -1, 1828], [0, 1, 0, 1, -1794],
  [0, 0, 0, 3, -1749], [0, 1, -1, 1, -1565], [1, 0, 0, 1, -1491], [0, 1, 1, 1, -1475],
  [0, 1, 1, -1, -1410], [0, 1, 0, -1, -1344], [1, 0, 0, -1, -1335], [0, 0, 3, 1, 1107],
  [4, 0, 0, -1, 1021], [4, 0, -1, 1, 833],
]

const distanceTerms: PeriodicTerm[] = [
  [0, 0, 1, 0, -20905355], [2, 0, -1, 0, -3699111], [2, 0, 0, 0, -2955968], [0, 0, 2, 0, -569925],
  [0, 1, 0, 0, 48888], [0, 0, 0, 2, -3149], [2, 0, -2, 0, 246158], [2, -1, -1, 0, -152138],
  [2, 0, 1, 0, -170733], [2, -1, 0, 0, -204586], [0, 1, -1, 0, -129620], [1, 0, 0, 0, 108743],
  [0, 1, 1, 0, 104755], [2, 0, 0, -2, 10321], [0, 0, 1, -2, 79661], [4, 0, -1, 0, -34782],
  [0, 0, 3, 0, -23210], [4, 0, -2, 0, -21636], [2, 1, -1, 0, 24208], [2, 1, 0, 0, 30824],
  [1, 0, -1, 0, -8379], [2, -1, 1, 0, -16675], [2, 0, 2, 0, -12831], [4, 0, 0, 0, -10445],
]

function radians(degrees: number) {
  return (degrees * Math.PI) / 180
}

function normalizeDegrees(degrees: number) {
  return ((degrees % 360) + 360) % 360
}

function lunarElements(date: Date) {
  const jd = date.getTime() / 86_400_000 + 2440587.5
  const t = (jd - 2451545) / 36525
  const t2 = t * t
  const d = radians(normalizeDegrees(297.8501921 + 445267.1114034 * t - 0.0018819 * t2))
  const m = radians(normalizeDegrees(357.5291092 + 35999.0502909 * t - 0.0001536 * t2))
  const mp = radians(normalizeDegrees(134.9633964 + 477198.8675055 * t + 0.0087414 * t2))
  const f = radians(normalizeDegrees(93.272095 + 483202.0175233 * t - 0.0036539 * t2))
  const e = 1 - 0.002516 * t - 0.0000074 * t2
  const sum = (terms: PeriodicTerm[]) => terms.reduce((total, [dMul, mMul, mpMul, fMul, coefficient]) => {
    const eccentricity = e ** Math.abs(mMul)
    return total + coefficient * eccentricity * Math.sin(dMul * d + mMul * m + mpMul * mp + fMul * f)
  }, 0)
  const lPrime = radians(normalizeDegrees(218.3164477 + 481267.88123421 * t - 0.0015786 * t2))
  const longitudeDegrees = normalizeDegrees((lPrime * 180) / Math.PI + sum(longitudeTerms) / 1_000_000)
  const latitudeDegrees = sum(latitudeTerms) / 1_000_000
  const distanceKm = 385000.56 + sum(distanceTerms) / 1000
  const solarMeanLongitude = normalizeDegrees(280.46646 + 36000.76983 * t + 0.0003032 * t2)
  const solarMeanAnomaly = radians(normalizeDegrees(357.52911 + 35999.05029 * t - 0.0001537 * t2))
  const solarCenter =
    (1.914602 - 0.004817 * t - 0.000014 * t2) * Math.sin(solarMeanAnomaly) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * solarMeanAnomaly) +
    0.000289 * Math.sin(3 * solarMeanAnomaly)
  const solarLongitude = normalizeDegrees(solarMeanLongitude + solarCenter)
  const elongation = normalizeDegrees(longitudeDegrees - solarLongitude)
  const librationLongitude =
    6.29 * Math.sin(mp) + 1.27 * Math.sin(2 * d - mp) + 0.66 * Math.sin(2 * d) +
    0.21 * Math.sin(2 * mp) - 0.19 * Math.sin(m)
  const librationLatitude =
    6.68 * Math.sin(f) + 0.28 * Math.sin(mp + f) + 0.28 * Math.sin(f - mp) - 0.17 * Math.sin(f - 2 * d)
  return { distanceKm, latitudeDegrees, elongation, librationLongitude, librationLatitude }
}

function phaseName(age: number) {
  const phase = age / SYNODIC_DAYS
  if (phase < 0.035 || phase >= 0.965) return 'New Moon'
  if (phase < 0.215) return 'Waxing Crescent'
  if (phase < 0.285) return 'First Quarter'
  if (phase < 0.465) return 'Waxing Gibbous'
  if (phase < 0.535) return 'Full Moon'
  if (phase < 0.715) return 'Waning Gibbous'
  if (phase < 0.785) return 'Last Quarter'
  return 'Waning Crescent'
}

export function calculateLocalEphemeris(date = new Date()): LunarEphemeris {
  const elements = lunarElements(date)
  const ageDays = (elements.elongation / 360) * SYNODIC_DAYS
  const phaseAngle = radians(elements.elongation)
  const distanceKm = elements.distanceKm
  const velocityKms = 1.022 * Math.sqrt(2 * SEMIMAJOR_KM / distanceKm - 1)

  return {
    source: 'Computed Local Ephemeris',
    distanceKm,
    velocityKms,
    illumination: (1 - Math.cos(phaseAngle)) / 2,
    phase: phaseName(ageDays),
    phaseAngleDegrees: Math.abs(180 - elements.elongation),
    ageDays,
    librationLongitude: elements.librationLongitude,
    librationLatitude: elements.librationLatitude,
    phaseSource: 'Local Meeus',
    librationSource: 'Local Meeus',
    updatedAt: date.toISOString(),
  }
}

type StateVector = { position: [number, number, number]; velocity: [number, number, number] }

function parseHorizonsVectors(responseText: string): StateVector | null {
  const row = responseText.match(/\$\$SOE([\s\S]*?)\$\$EOE/)?.[1]
  if (!row) return null
  const values = Object.fromEntries([...row.matchAll(/\b([XYZ])\s*=\s*([-+\d.E]+)/g)].map((match) => [match[1], Number(match[2])]))
  const velocities = Object.fromEntries([...row.matchAll(/\bV([XYZ])\s*=\s*([-+\d.E]+)/g)].map((match) => [match[1], Number(match[2])]))
  if (!['X', 'Y', 'Z', 'VX', 'VY', 'VZ'].every((key) => Number.isFinite(values[key] ?? velocities[key]))) return null
  return {
    position: [values.X, values.Y, values.Z],
    velocity: [velocities.VX, velocities.VY, velocities.VZ],
  }
}

export async function getLunarEphemeris(date = new Date()): Promise<LunarEphemeris> {
  const fallback = calculateLocalEphemeris(date)
  // JPL Horizons does not provide CORS headers for ordinary static-site browser
  // requests. Keep the live endpoint opt-in behind a same-origin/CORS-enabled
  // deployment configuration instead of generating repeated browser console
  // failures on every ephemeris refresh.
  if (typeof window !== 'undefined' && import.meta.env.VITE_JPL_LIVE !== 'true') return fallback
  const start = date.toISOString().slice(0, 16).replace('T', ' ')
  const stop = new Date(date.getTime() + 60_000).toISOString().slice(0, 16).replace('T', ' ')
  const requestVectors = async (target: '301' | '10') => {
    const params = new URLSearchParams({
      format: 'json',
      COMMAND: `'${target}'`,
      CENTER: "'500@399'",
      MAKE_EPHEM: "'YES'",
      EPHEM_TYPE: "'VECTORS'",
      START_TIME: `'${start}'`,
      STOP_TIME: `'${stop}'`,
      STEP_SIZE: "'1 m'",
      VEC_TABLE: "'2'",
      OUT_UNITS: "'AU-D'",
    })
    const response = await fetch(`https://ssd.jpl.nasa.gov/api/horizons.api?${params}`, { signal: AbortSignal.timeout(3500) })
    if (!response.ok) return null
    const json = (await response.json()) as { result?: string }
    return json.result ? parseHorizonsVectors(json.result) : null
  }
  try {
    const [moonResult, sunResult] = await Promise.allSettled([requestVectors('301'), requestVectors('10')])
    const moon = moonResult.status === 'fulfilled' ? moonResult.value : null
    const sun = sunResult.status === 'fulfilled' ? sunResult.value : null
    if (!moon) return fallback
    const auKm = 149_597_870.7
    const distanceKm = Math.hypot(...moon.position) * auKm
    const velocityKms = Math.hypot(...moon.velocity) * auKm / 86400
    if (!sun) return {
      ...fallback,
      source: 'Live JPL Horizons',
      distanceKm,
      velocityKms,
    }

    const earthVector = moon.position.map((component) => -component)
    const sunVector = sun.position.map((component, index) => component - moon.position[index])
    const dot = earthVector.reduce((sum, component, index) => sum + component * sunVector[index], 0)
    const earthMagnitude = Math.hypot(...earthVector)
    const sunMagnitude = Math.hypot(...sunVector)
    const phaseAngleDegrees = Math.acos(Math.max(-1, Math.min(1, dot / (earthMagnitude * sunMagnitude)))) * (180 / Math.PI)
    return {
      ...fallback,
      source: 'Live JPL Horizons',
      distanceKm,
      velocityKms,
      illumination: (1 + Math.cos(radians(phaseAngleDegrees))) / 2,
      phaseAngleDegrees,
      phaseSource: 'JPL Horizons vectors',
    }
  } catch {
    return fallback
  }
}
