import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity, ArrowDown, ArrowUpRight, Atom, BookOpen, Check, ChevronDown, CircleDot,
  Compass, ExternalLink, Globe2, Gauge, Layers3, LocateFixed, Moon, Orbit, Pause,
  Play, Radio, RotateCcw, Ruler, Search, SlidersHorizontal, Sparkles, Sun, Telescope,
  Waves, X, Zap,
} from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { calculateLocalEphemeris, getLunarEphemeris, type LunarEphemeris } from './services/lunarEphemeris'
import {
  useMoonStore, type Feature, type Mission, type ObservatoryMode, type QualityTier, type UnitSystem, type Visualization,
} from './store/useMoonStore'
import { LunarScene } from './three/LunarScene'
import './App.css'

type Facts = {
  title: string
  source: string
  sourceStatus: string
  provenance: string
  physical: Record<string, { value: number | null; unit: string; note?: string }>
  orbit: Record<string, { value: number | null; unit: string; note?: string }>
  exosphere: { pressure: { value: number | null; unit: string; note: string }; composition: string[]; note: string }
}
type Manifest = { generatedAt: string; assets: Array<{ name: string; sourceUrl: string; status: string; licenseCredit: string; detail?: string }>; sources: Array<{ name: string; sourceUrl: string; status: string; detail?: string }> }
type ModeInfo = { id: ObservatoryMode; label: string; description: string; icon: typeof Orbit; eyebrow: string }

const modes: ModeInfo[] = [
  { id: 'atlas', label: 'Lunar atlas', description: 'Surface & topography', icon: Globe2, eyebrow: '01 / SURFACE CARTOGRAPHY' },
  { id: 'interior', label: 'Deep interior', description: 'Layers & moonquakes', icon: Layers3, eyebrow: '02 / SEISMIC INTERIOR' },
  { id: 'orbit', label: 'Orbital mechanics', description: 'Phases & libration', icon: Orbit, eyebrow: '03 / CELESTIAL MECHANICS' },
  { id: 'missions', label: 'Mission archive', description: '70 years of exploration', icon: Radio, eyebrow: '04 / EXPLORATION CHRONICLE' },
  { id: 'physics', label: 'Physics laboratory', description: 'Gravity, ranging, origin', icon: Activity, eyebrow: '05 / EXPERIMENTAL PHYSICS' },
  { id: 'library', label: 'Field notes', description: 'Facts & data sources', icon: BookOpen, eyebrow: '06 / SCIENTIFIC COMPENDIUM' },
]

const visualizations: Array<{ id: Visualization; label: string; color: string }> = [
  { id: 'natural', label: 'Natural color', color: '#e6e2d7' },
  { id: 'elevation', label: 'LOLA elevation', color: '#57c1c5' },
  { id: 'thermal', label: 'Thermal contrast', color: '#ff9d59' },
  { id: 'gravity', label: 'Gravity & crust', color: '#8a92ff' },
  { id: 'south-pole', label: 'South pole PSR', color: '#72c7f2' },
]

const layers = [
  { name: 'Crust', depth: '0–50 km', composition: 'Anorthositic highlands; basaltic plains', note: 'Thinner below near-side maria, thicker on the far-side highlands.' },
  { name: 'Silicate mantle', depth: '50–1,350 km', composition: 'Olivine- and pyroxene-rich silicates', note: 'Solid rock that convects slowly and records lunar differentiation.' },
  { name: 'Partial-melt zone', depth: '1,350–1,480 km', composition: 'Hot, partially molten silicate', note: 'A low-velocity zone inferred from lunar seismic observations.' },
  { name: 'Fluid outer iron core', depth: '1,480–1,610 km', composition: 'Iron-rich liquid alloy', note: 'Small, fluid layer constrained by seismic and rotational studies.' },
  { name: 'Solid inner iron core', depth: '1,610–1,737 km', composition: 'Iron-rich solid inner core', note: 'A small central solid region; dimensions remain model-dependent.' },
]

const storyStages = [
  { title: 'Theia approaches', detail: 'A Mars-sized protoplanet shares the young inner Solar System with proto-Earth.' },
  { title: 'A grazing impact', detail: 'A high-energy collision ejects mantle material into orbit; the exact impact geometry remains an active research question.' },
  { title: 'Debris in orbit', detail: 'Hot silicate material spreads into a dense circumterrestrial disk.' },
  { title: 'Rapid accretion', detail: 'Debris coalesces gravitationally; the early Moon is intensely heated.' },
  { title: 'Crust & bombardment', detail: 'A primitive crust cools while impacts reshape the surface.' },
  { title: 'Tidal evolution', detail: 'Tidal interactions slow lunar rotation and gradually move the Moon outward.' },
]

const encyclopediaTopics = [
  { id: 'geology', label: 'Terrain & geology', title: 'A world of basalt and anorthosite', body: 'The lunar highlands are ancient, bright, and heavily cratered. Dark maria are younger basaltic lava plains that flooded giant impact basins. The regolith is a fragmented blanket of impact-made dust, glass, and rock.' },
  { id: 'water', label: 'Water & polar cold traps', title: 'Ice in permanent shadow', body: 'Some deep polar crater floors receive no direct sunlight. These permanently shadowed regions can preserve cold-trapped water and other volatiles over long timescales; their abundance and accessibility vary by location.' },
  { id: 'environment', label: 'Exosphere & extremes', title: 'A near-vacuum, not an atmosphere', body: 'The Moon has an extremely tenuous, surface-bound exosphere. Its atoms are supplied by solar wind, micrometeorite impacts, and internal processes. Equatorial surface temperatures vary enormously between lunar day and night.' },
  { id: 'gravity', label: 'Gravity & crust', title: 'A lopsided interior', body: 'GRAIL gravity measurements revealed mass concentrations associated with large impact basins. The near side has a thinner crust on average than the far side, and the Moon has no global present-day dipole field.' },
  { id: 'tides', label: 'Tides & calendars', title: 'The Moon in motion', body: 'The synodic cycle sets the familiar phases and averages 29.530589 days. Earth’s tides transfer angular momentum to the lunar orbit, increasing the mean Earth–Moon distance by about 3.8 cm per year.' },
]

function formatNumber(value: number, digits = 0) {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: digits }).format(value)
}

function km(value: number, units: UnitSystem, digits = 0) {
  return units === 'metric' ? `${formatNumber(value, digits)} km` : `${formatNumber(value * 0.621371, digits)} mi`
}

function kmps(value: number, units: UnitSystem, digits = 2) {
  return units === 'metric' ? `${formatNumber(value, digits)} km/s` : `${formatNumber(value * 2236.936, 0)} mph`
}

function degrees(value: number) {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}°`
}

function localClock(date: Date) {
  return new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'UTC' }).format(date)
}

function DataPill({ children, tone = 'cyan' }: { children: ReactNode; tone?: 'cyan' | 'amber' | 'green' | 'rose' }) {
  return <span className={`data-pill ${tone}`}><span className="pill-dot" />{children}</span>
}

function GlassPanel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`glass-panel ${className}`}>{children}</section>
}

function ModuleHeader({ eyebrow, title, caption }: { eyebrow: string; title: string; caption: string }) {
  return <div className="module-heading">
    <span className="eyebrow">{eyebrow}</span>
    <h2>{title}</h2>
    <p>{caption}</p>
  </div>
}

function AtlasPanel({ features, units }: { features: Feature[]; units: UnitSystem }) {
  const visualization = useMoonStore((state) => state.visualization)
  const setVisualization = useMoonStore((state) => state.setVisualization)
  const selected = useMoonStore((state) => state.selectedFeature)
  const setSelected = useMoonStore((state) => state.selectFeature)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const categories = ['All', ...Array.from(new Set(features.map((feature) => feature.type))).slice(0, 7)]
  const filtered = features.filter((feature) =>
    (category === 'All' || feature.type === category) &&
    `${feature.name} ${feature.type} ${feature.description}`.toLowerCase().includes(query.toLowerCase()),
  ).slice(0, 80)
  return <>
    <ModuleHeader eyebrow="01 / SURFACE CARTOGRAPHY" title="Lunar atlas" caption="Navigate the terrain, compare global data layers, and inspect named features." />
    <div className="visual-mode-list" aria-label="Surface visualization">
      {visualizations.map((mode) => <button key={mode.id} className={`visual-mode ${visualization === mode.id ? 'active' : ''}`} onClick={() => setVisualization(mode.id)}>
        <span className="mode-swatch" style={{ '--swatch': mode.color } as React.CSSProperties} />
        <span>{mode.label}</span>
        {visualization === mode.id && <Check size={13} />}
      </button>)}
    </div>
    <div className="micro-note"><span className="micro-signal" />{visualization === 'natural' ? 'LROC color + LOLA elevation' : visualization === 'thermal' ? 'Schematic · approx. 390 K sunlit / 95 K night' : `Schematic · ${visualizations.find((item) => item.id === visualization)?.label}`}</div>
    <div className="section-rule" />
    <div className="section-label"><span>FEATURE EXPLORER</span><span>{filtered.length} shown</span></div>
    <label className="search-field">
      <Search size={15} />
      <input aria-label="Search lunar features" placeholder="Search named terrain…" value={query} onChange={(event) => setQuery(event.target.value)} />
      {query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={14} /></button>}
    </label>
    <div className="category-scroller">
      {categories.map((item) => <button key={item} className={`filter-chip ${category === item ? 'chosen' : ''}`} onClick={() => setCategory(item)}>{item}</button>)}
    </div>
    <div className="feature-results">
      {filtered.map((feature) => <button key={feature.name} className={`feature-row ${selected?.name === feature.name ? 'selected' : ''}`} onClick={() => setSelected(feature)}>
        <span className={`feature-icon ${feature.type.replaceAll(' ', '-')}`}><CircleDot size={13} /></span>
        <span className="feature-main"><strong>{feature.name}</strong><small>{feature.type} · {km(feature.diameterKm, units)} across</small></span>
        <span className="feature-coordinate">{degrees(feature.longitude)}<br />{degrees(feature.latitude)}</span>
        <ArrowUpRight size={13} className="feature-arrow" />
      </button>)}
      {filtered.length === 0 && <div className="empty-state">No matching features in the curated catalog.</div>}
    </div>
    {selected && <div className="selected-detail">
      <div className="detail-topline"><span>SELECTED FEATURE</span><button aria-label="Clear selected feature" onClick={() => setSelected(null)}><X size={14} /></button></div>
      <strong>{selected.name}</strong>
      <p>{selected.description}</p>
      <div className="detail-stats"><span>{degrees(selected.longitude)} E</span><span>{degrees(selected.latitude)} N</span><span>{km(selected.diameterKm, units)}</span></div>
    </div>}
  </>
}

function InteriorPanel() {
  const active = useMoonStore((state) => state.interiorLayer)
  const setLayer = useMoonStore((state) => state.setInteriorLayer)
  const cutaway = useMoonStore((state) => state.cutaway)
  const setCutaway = useMoonStore((state) => state.setCutaway)
  const triggerQuake = useMoonStore((state) => state.triggerQuake)
  const [quakeType, setQuakeType] = useState('Deep moonquake')
  const selectedLayer = layers.find((layer) => layer.name === active) ?? layers[0]
  return <>
    <ModuleHeader eyebrow="02 / SEISMIC INTERIOR" title="Beneath the regolith" caption="A model cross-section from anorthositic crust to the small iron-rich core." />
    <div className="cutaway-controls">
      <div className="section-label"><span>SECTION APERTURE</span><span>{Math.round(cutaway * 100)}%</span></div>
      <input aria-label="Interior cutaway aperture" className="range-control" type="range" min="0.12" max="0.84" step="0.01" value={cutaway} onChange={(event) => setCutaway(Number(event.target.value))} />
      <p>Drag to open the shell wedge. Layer thicknesses are not to scale.</p>
    </div>
    <div className="layer-list">
      {layers.map((layer, index) => <button key={layer.name} className={`layer-row ${active === layer.name ? 'active' : ''}`} onClick={() => setLayer(layer.name)}>
        <span className={`layer-orb layer-${index}`}><span /></span>
        <span><strong>{layer.name}</strong><small>{layer.depth}</small></span>
        {active === layer.name && <span className="layer-ping" />}
      </button>)}
    </div>
    <div className="layer-detail">
      <span className="eyebrow">LAYER PROFILE</span>
      <h3>{selectedLayer.name}</h3>
      <div className="layer-composition">{selectedLayer.composition}</div>
      <p>{selectedLayer.note}</p>
    </div>
    <div className="quake-control">
      <div className="section-label"><span>MOONQUAKE SIMULATOR</span><span className="model-label">EDUCATIONAL MODEL</span></div>
      <div className="quake-row">
        <select aria-label="Moonquake focus type" value={quakeType} onChange={(event) => setQuakeType(event.target.value)}>
          <option>Deep moonquake</option><option>Shallow moonquake</option><option>Meteorite impact</option><option>Thermal moonquake</option>
        </select>
        <button className="action-button" onClick={triggerQuake}><Activity size={14} />Propagate wave</button>
      </div>
    </div>
  </>
}

function OrbitPanel({ ephemeris, clock, units }: { ephemeris: LunarEphemeris; clock: Date; units: UnitSystem }) {
  const day = useMoonStore((state) => state.orbitDay)
  const setDay = useMoonStore((state) => state.setOrbitDay)
  const playing = useMoonStore((state) => state.orbitPlaying)
  const toggle = useMoonStore((state) => state.toggle)
  const speed = useMoonStore((state) => state.orbitSpeed)
  const setSpeed = useMoonStore((state) => state.setOrbitSpeed)
  const exaggerated = useMoonStore((state) => state.exaggeratedLibration)
  const tidalVectors = useMoonStore((state) => state.tidalVectors)
  const setLibration = useMoonStore((state) => state.toggle)
  const setTides = useMoonStore((state) => state.toggle)
  const current = calculateLocalEphemeris(new Date(clock.getTime() + day * 86_400_000))
  const setPreset = (preset: string) => {
    const values: Record<string, number> = { 'New Moon': 0, 'First Quarter': 7.3826, 'Full Moon': 14.7653, 'Last Quarter': 22.148 }
    if (preset in values) setDay(values[preset])
    if (preset === 'Perigee') setDay(-1.7)
    if (preset === 'Apogee') setDay(12)
    if (preset === 'Solar eclipse') setDay(0)
    if (preset === 'Lunar eclipse') setDay(14.7653)
  }
  const presets = ['New Moon', 'First Quarter', 'Full Moon', 'Last Quarter', 'Solar eclipse', 'Lunar eclipse', 'Perigee', 'Apogee']
  return <>
    <ModuleHeader eyebrow="03 / CELESTIAL MECHANICS" title="Earth, Moon, Sun" caption="Trace the inclined orbit, phase cycle, eclipse geometry, and optical libration." />
    <div className="ephemeris-badge"><span className={`signal ${ephemeris.source.includes('JPL') ? 'live' : ''}`} /><span>{ephemeris.source} · phase {ephemeris.phaseSource} / libration {ephemeris.librationSource}</span><span className="badge-time">{localClock(new Date(ephemeris.updatedAt))} UTC</span></div>
    <div className="orbit-readout">
      <div className="orbit-phase"><div className="phase-orb"><span style={{ '--phase': `${current.illumination * 100}%` } as React.CSSProperties} /></div><div><span className="eyebrow">CURRENT PHASE</span><strong>{current.phase}</strong></div></div>
      <div className="readout-grid">
        <div><small>EARTH DISTANCE</small><strong>{km(current.distanceKm, units)}</strong></div>
        <div><small>ILLUMINATED</small><strong>{Math.round(current.illumination * 100)}<i>%</i></strong></div>
        <div><small>ORBITAL SPEED</small><strong>{formatNumber(current.velocityKms, 3)}<i> km/s</i></strong></div>
        <div><small>OPTICAL LIBRATION</small><strong>{degrees(current.librationLongitude * (exaggerated ? 3 : 1))}<i> lon</i></strong></div>
      </div>
      <div className="libration-readout"><span>APPROX. SURFACE VISIBLE OVER TIME</span><strong>~59%</strong><span>optical libration reveals the limb</span></div>
    </div>
    <div className="section-rule" />
    <div className="section-label"><span>PHASE & EVENT PRESETS</span><span>5.145° inclination</span></div>
    <div className="preset-grid">
      {presets.map((preset, index) => <button key={preset} className={`preset-button ${index > 3 ? 'event-preset' : ''}`} onClick={() => setPreset(preset)}>
        {index > 3 ? <Zap size={12} /> : <Moon size={12} />}{preset}
      </button>)}
    </div>
    <div className="scrubber-block">
      <div className="section-label"><span>TIME SCRUBBER</span><span>{day >= 0 ? '+' : ''}{day.toFixed(1)} d</span></div>
      <input aria-label="Lunar orbital time scrubber" type="range" min="-29.53" max="29.53" step="0.05" value={day} onChange={(event) => setDay(Number(event.target.value))} className="range-control" />
      <div className="scrubber-actions">
        <button className="icon-action" aria-label={playing ? 'Pause time scrubber' : 'Play time scrubber'} onClick={() => toggle('orbitPlaying')}>{playing ? <Pause size={14} /> : <Play size={14} />}</button>
        <div className="speed-selector"><span>RATE</span>{[1, 10, 100].map((rate) => <button key={rate} className={speed === rate ? 'active' : ''} onClick={() => setSpeed(rate)}>{rate}×</button>)}</div>
        <button className={`text-toggle ${exaggerated ? 'on' : ''}`} onClick={() => setLibration('exaggeratedLibration')}>Libration ×3</button>
        <button className={`text-toggle ${tidalVectors ? 'on' : ''}`} onClick={() => setTides('tidalVectors')}><Waves size={12} /> Tidal vectors</button>
      </div>
    </div>
    <p className="fine-print">Eclipse presets align phase; lunar-node proximity is simplified. The Moon’s orbit is tilted, so most new and full moons do not eclipse.</p>
    <div className="orbit-source">{km(ephemeris.distanceKm, units)} live distance · mean recession ≈ 3.8 cm/year</div>
  </>
}

function MissionsPanel({ missions, units }: { missions: Mission[]; units: UnitSystem }) {
  const selected = useMoonStore((state) => state.selectedMission)
  const setSelected = useMoonStore((state) => state.selectMission)
  const [query, setQuery] = useState('')
  const [agency, setAgency] = useState('All agencies')
  const [status, setStatus] = useState('All statuses')
  const [kind, setKind] = useState('All types')
  const agencies = ['All agencies', ...Array.from(new Set(missions.map((mission) => mission.agency))).sort()]
  const statuses = ['All statuses', ...Array.from(new Set(missions.map((mission) => mission.status))).sort()]
  const types = ['All types', ...Array.from(new Set(missions.map((mission) => mission.type))).sort()]
  const filtered = missions.filter((mission) =>
    (agency === 'All agencies' || mission.agency === agency) &&
    (status === 'All statuses' || mission.status === status) &&
    (kind === 'All types' || mission.type === kind) &&
    `${mission.name} ${mission.agency} ${mission.achievement} ${mission.launchDate ?? ''}`.toLowerCase().includes(query.toLowerCase()),
  )
  const select = (mission: Mission) => setSelected(mission)
  return <>
    <ModuleHeader eyebrow="04 / EXPLORATION CHRONICLE" title="Mission archive" caption="From the first lunar encounter to robotic landers and the next crewed era." />
    <div className="mission-eras">
      <div><span>1959—1976</span><strong>Space Race</strong><i>First encounters</i></div>
      <div><span>1990—2019</span><strong>Robotic era</strong><i>Global survey</i></div>
      <div><span>2020—NOW</span><strong>Return era</strong><i>South-polar science</i></div>
    </div>
    <label className="search-field">
      <Search size={15} /><input aria-label="Search missions" placeholder="Find a mission or discovery…" value={query} onChange={(event) => setQuery(event.target.value)} />
      {query && <button aria-label="Clear mission search" onClick={() => setQuery('')}><X size={14} /></button>}
    </label>
    <div className="mission-filters">
      <label><span>AGENCY</span><select aria-label="Filter by agency" value={agency} onChange={(event) => setAgency(event.target.value)}>{agencies.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label><span>STATUS</span><select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label><span>MISSION TYPE</span><select aria-label="Filter by mission type" value={kind} onChange={(event) => setKind(event.target.value)}>{types.map((item) => <option key={item}>{item}</option>)}</select></label>
    </div>
    <div className="section-label"><span>MISSION LOG</span><span>{filtered.length} records</span></div>
    <div className="mission-results">
      {filtered.map((mission) => <button className={`mission-row ${selected?.name === mission.name ? 'selected' : ''}`} key={mission.name} onClick={() => select(mission)}>
        <span className={`mission-status status-${mission.status.toLowerCase()}`} />
        <span className="mission-content">
          <strong>{mission.name}<small>{mission.launchDate ? new Date(`${mission.launchDate}T00:00:00Z`).getUTCFullYear() : 'DATE TBD'}</small></strong>
          <span>{mission.agency} · {mission.type}</span>
        </span>
        <span className="mission-type-icon">{mission.type === 'crewed' ? 'CREW' : mission.status === 'Planned' ? 'PLAN' : 'DATA'}</span>
      </button>)}
      {!filtered.length && <div className="empty-state">No missions match these filters.</div>}
    </div>
    {selected && <div className="selected-detail mission-detail">
      <div className="detail-topline"><span>MISSION BRIEF</span><button aria-label="Close mission brief" onClick={() => setSelected(null)}><X size={14} /></button></div>
      <strong>{selected.name}</strong>
      <p>{selected.achievement}</p>
      <div className="detail-stats">
        <span>{selected.launchDate ?? 'Launch date unconfirmed'}</span>
        <span>{selected.longitude !== null && selected.latitude !== null ? `${degrees(selected.longitude)} E · ${degrees(selected.latitude)} N` : 'No surface coordinate'}</span>
        <span>{selected.status}</span>
      </div>
      {selected.reference && <a className="source-link" href={selected.reference} target="_blank" rel="noreferrer">Official mission record <ExternalLink size={12} /></a>}
      {selected.longitude !== null && selected.latitude !== null && <span className="coordinate-note">IAU East longitude & planetocentric latitude · {units === 'imperial' ? 'Distance labels in mi' : 'Coordinates in degrees'}</span>}
    </div>}
  </>
}

function GravityLab() {
  const units = useMoonStore((state) => state.unitSystem)
  const [gravity, setGravity] = useState(1.62)
  const [velocity, setVelocity] = useState(5)
  const [angle, setAngle] = useState(45)
  const [dropCount, setDropCount] = useState(0)
  const flight = (2 * velocity * Math.sin(angle * Math.PI / 180)) / gravity
  const apex = (velocity ** 2 * Math.sin(angle * Math.PI / 180) ** 2) / (2 * gravity)
  const range = (velocity ** 2 * Math.sin(2 * angle * Math.PI / 180)) / gravity
  const gravityPresets = [{ label: 'Moon', value: 1.62 }, { label: 'Mars', value: 3.71 }, { label: 'Earth', value: 9.81 }, { label: 'Jupiter', value: 24.79 }, { label: 'Ceres', value: 0.27 }]
  return <>
    <div className="lab-switcher">
      {gravityPresets.map((planet) => <button className={gravity === planet.value ? 'active' : ''} key={planet.label} onClick={() => setGravity(planet.value)}>{planet.label}</button>)}
    </div>
    <div className="gravity-comparison">
      <div><span>EARTH</span><strong>9.81</strong><small>m/s²</small><i className="gravity-bar earth-bar" /></div>
      <div className="gravity-current"><span>SELECTED BODY</span><strong>{gravity.toFixed(2)}</strong><small>m/s²</small><i className="gravity-bar moon-bar" /></div>
    </div>
    <div className="physics-control">
      <div className="section-label"><span>CUSTOM GRAVITY</span><span>{gravity.toFixed(2)} m/s²</span></div>
      <input aria-label="Custom gravity" className="range-control" type="range" min="0.05" max="25" step="0.01" value={gravity} onChange={(event) => setGravity(Number(event.target.value))} />
    </div>
    <div className="projectile-controls">
      <div className="section-label"><span>PROJECTILE FLIGHT</span><span>vacuum model</span></div>
      <label>Launch speed <span>{velocity.toFixed(1)} m/s</span><input aria-label="Projectile launch speed" className="range-control" type="range" min="1" max="30" step="0.5" value={velocity} onChange={(event) => setVelocity(Number(event.target.value))} /></label>
      <label>Launch angle <span>{angle}°</span><input aria-label="Projectile launch angle" className="range-control" type="range" min="5" max="85" step="1" value={angle} onChange={(event) => setAngle(Number(event.target.value))} /></label>
    </div>
    <div className="projectile-results">
      <div><small>FLIGHT TIME</small><strong>{flight.toFixed(1)}<i> s</i></strong></div>
      <div><small>APEX HEIGHT</small><strong>{units === 'metric' ? `${apex.toFixed(1)} m` : `${(apex * 3.28084).toFixed(1)} ft`}</strong></div>
      <div><small>RANGE</small><strong>{units === 'metric' ? `${range.toFixed(1)} m` : `${(range * 3.28084).toFixed(1)} ft`}</strong></div>
    </div>
    <button className="action-button wide-action" onClick={() => setDropCount((count) => count + 1)}><ArrowDown size={14} />Run drop test <span>{dropCount ? `${dropCount} runs` : 'Moon vs Earth'}</span></button>
    <div className="escape-velocity"><span>ESCAPE VELOCITY</span><strong>Moon 2.38 km/s</strong><span>Earth 11.19 km/s</span></div>
  </>
}

function RangingLab() {
  const distance = useMoonStore((state) => state.rangeDistance)
  const setDistance = useMoonStore((state) => state.setRangeDistance)
  const roundTrip = (distance * 2) / 299792.458
  return <>
    <ModuleHeader eyebrow="05A / LASER RANGING" title="A beam across worlds" caption="Pulse timing to lunar retroreflectors constrains the Earth–Moon distance." />
    <div className="ranging-display">
      <span className="eyebrow">LASER ROUND-TRIP LIGHT TIME</span>
      <strong>{roundTrip.toFixed(3)}<i> s</i></strong>
      <div className="ranging-wave"><span /><span /><span /><span /><span /><span /><span /></div>
      <div className="ranging-endpoints"><span><i className="earth-indicator" />EARTH STATION</span><span>APOLLO REFLECTOR<i className="moon-indicator" /></span></div>
    </div>
    <div className="section-label"><span>EARTH–MOON DISTANCE</span><span>{formatNumber(distance)} km</span></div>
    <input aria-label="Earth–Moon distance" className="range-control" type="range" min="356500" max="406700" step="100" value={distance} onChange={(event) => setDistance(Number(event.target.value))} />
    <div className="distance-endpoints"><span>Perigee · 356,500 km</span><span>Apogee · 406,700 km</span></div>
    <div className="physics-note"><Radio size={14} /><p>A short laser pulse reflects from lunar corner-cube arrays. Real ranging stations use precise timing, atmospheric corrections, and many repeated returns.</p></div>
    <DataPill tone="green">Speed of light · 299,792 km/s</DataPill>
  </>
}

function FormationLab() {
  const stage = useMoonStore((state) => state.formationStage)
  const setStage = useMoonStore((state) => state.setFormationStage)
  const step = storyStages[stage]
  return <>
    <ModuleHeader eyebrow="05B / FORMATION SCENARIO" title="A world takes shape" caption="An interactive, schematic storyboard of the giant-impact hypothesis." />
    <div className="formation-date"><span>≈ 4.5 BILLION YEARS AGO</span><strong>Giant-impact hypothesis</strong></div>
    <div className="story-selector">
      {storyStages.map((item, index) => <button key={item.title} className={stage === index ? 'active' : ''} onClick={() => setStage(index)} aria-label={`Stage ${index + 1}: ${item.title}`}>
        <span>{String(index + 1).padStart(2, '0')}</span>
        <i />
      </button>)}
    </div>
    <div className="story-detail"><span>STAGE {String(stage + 1).padStart(2, '0')} / 06</span><h3>{step.title}</h3><p>{step.detail}</p></div>
    <div className="story-controls">
      <button className="icon-action" aria-label="Previous formation stage" onClick={() => setStage(Math.max(0, stage - 1))}><ArrowDown size={14} className="previous-stage" /></button>
      <input aria-label="Formation story stage" type="range" min="0" max="5" step="1" value={stage} onChange={(event) => setStage(Number(event.target.value))} className="range-control" />
      <button className="icon-action" aria-label="Next formation stage" onClick={() => setStage(Math.min(5, stage + 1))}><ArrowDown size={14} className="next-stage" /></button>
    </div>
    <div className="model-disclaimer">Illustrative sequence · impact conditions, disk evolution, and accretion timescales remain research topics.</div>
  </>
}

function PhysicsPanel() {
  const lab = useMoonStore((state) => state.lab)
  const setLab = useMoonStore((state) => state.setLab)
  const tabs: Array<{ id: 'gravity' | 'ranging' | 'formation'; label: string; icon: typeof Atom }> = [
    { id: 'gravity', label: 'Gravity', icon: Gauge },
    { id: 'ranging', label: 'Laser ranging', icon: Radio },
    { id: 'formation', label: 'Giant impact', icon: Atom },
  ]
  return <>
    <div className="lab-header">
      <ModuleHeader eyebrow="05 / EXPERIMENTAL PHYSICS" title="Physics laboratory" caption="Three interactive models. Adjustable parameters, visible consequences." />
    </div>
    <div className="lab-tabs" role="tablist" aria-label="Physics laboratory">
      {tabs.map((tab) => <button role="tab" aria-selected={lab === tab.id} className={lab === tab.id ? 'active' : ''} key={tab.id} onClick={() => setLab(tab.id)}><tab.icon size={14} /><span>{tab.label}</span></button>)}
    </div>
    {lab === 'gravity' && <GravityLab />}
    {lab === 'ranging' && <RangingLab />}
    {lab === 'formation' && <FormationLab />}
  </>
}

function FactsTable({ facts, units }: { facts: Facts | null; units: UnitSystem }) {
  if (!facts) return <div className="empty-state">Fact sheet is still loading.</div>
  const physicalItems = [
    ['Mass', 'mass', (value: number) => units === 'metric' ? `${formatNumber(value / 1e22, 3)} × 10²² kg` : `${formatNumber(value * 2.20462, 0)} lb`],
    ['Mean radius', 'meanRadius', (value: number) => km(value, units, 1)],
    ['Equatorial radius', 'equatorialRadius', (value: number) => km(value, units, 1)],
    ['Polar radius', 'polarRadius', (value: number) => km(value, units, 1)],
    ['Mean density', 'meanDensity', (value: number) => `${formatNumber(value, 0)} kg/m³`],
    ['Surface gravity', 'surfaceGravity', (value: number) => `${formatNumber(value, 2)} m/s²`],
    ['Escape velocity', 'escapeVelocity', (value: number) => kmps(value, units, 2)],
    ['Gravitational parameter', 'gravitationalParameter', (value: number) => `${formatNumber(value, 1)} km³/s²`],
    ['Topographic range', 'topographicRange', (value: number) => km(value, units, 1)],
    ['Geometric albedo', 'geometricAlbedo', (value: number) => formatNumber(value, 2)],
  ] as const
  const orbitItems = [
    ['Mean distance', 'semimajorAxis', (value: number) => km(value, units)],
    ['Perigee', 'perigee', (value: number) => km(value, units)],
    ['Apogee', 'apogee', (value: number) => km(value, units)],
    ['Sidereal period', 'siderealPeriod', (value: number) => `${formatNumber(value, 3)} d`],
    ['Synodic period', 'synodicPeriod', (value: number) => `${formatNumber(value, 3)} d`],
    ['Eccentricity', 'eccentricity', (value: number) => formatNumber(value, 4)],
    ['Inclination', 'inclinationToEcliptic', (value: number) => `${formatNumber(value, 3)}°`],
    ['Mean orbital velocity', 'meanVelocity', (value: number) => kmps(value, units, 3)],
    ['Nodal precession', 'nodalPrecession', (value: number) => `${formatNumber(value, 1)} years`],
    ['Lunar recession', 'recessionRate', (value: number) => `${formatNumber(value, 1)} cm/year`],
  ] as const
  const render = (rows: readonly (readonly [string, string, (value: number) => string])[], section: Record<string, { value: number | null; unit: string }>) =>
    rows.map(([label, key, format]) => <div className="fact-row" key={key}><span>{label}</span><strong>{section[key]?.value == null ? '—' : format(section[key].value)}</strong></div>)
  return <div className="fact-list">
    <div className="fact-section-title"><span>PHYSICAL CHARACTERISTICS</span><span>NASA / NSSDC SNAPSHOT</span></div>
    {render(physicalItems, facts.physical)}
    <div className="fact-section-title"><span>ORBITAL PARAMETERS</span><span>MEAN VALUES</span></div>
    {render(orbitItems, facts.orbit)}
    <div className="fact-section-title"><span>EXOSPHERE</span><span>VARIABLE, SURFACE-BOUND</span></div>
    <div className="exosphere-note"><strong>Composition</strong><span>{facts.exosphere.composition.join(' · ')}</span><small>{facts.exosphere.pressure.note}</small></div>
    <p className="fine-print">{facts.provenance}</p>
  </div>
}

function SourcePanel({ manifest }: { manifest: Manifest | null }) {
  if (!manifest) return <div className="empty-state">Source manifest is loading.</div>
  return <div className="source-list">
    <div className="source-summary"><span className="source-orbit"><Orbit size={19} /></span><span><strong>Provenance, in the open</strong><small>Each dataset is labeled by how it arrived here.</small></span></div>
    {manifest.assets.map((item) => <div className="source-record" key={item.name}>
      <span className={`source-status ${item.status === 'live-downloaded' ? 'live' : 'cached'}`} />
      <span className="source-record-copy"><strong>{item.name}</strong><small>{item.licenseCredit}</small>{item.detail && <small>{item.detail}</small>}</span>
      <a href={item.sourceUrl} target="_blank" rel="noreferrer" aria-label={`Open source for ${item.name}`}><ExternalLink size={13} /></a>
    </div>)}
    <div className="fact-section-title"><span>REFERENCES CHECKED</span><span>{manifest.sources.length}</span></div>
    {manifest.sources.map((item) => <a className="reference-row" href={item.sourceUrl} target="_blank" rel="noreferrer" key={item.name}>
      <span><strong>{item.name}</strong><small>{item.detail ?? item.status}</small></span><ExternalLink size={12} />
    </a>)}
    <div className="source-footnote">NASA and USGS material is credited at its source. Curated records, computed values, and fallback textures are identified separately.</div>
  </div>
}

function LibraryPanel({ facts, manifest, features, missions, units }: { facts: Facts | null; manifest: Manifest | null; features: Feature[]; missions: Mission[]; units: UnitSystem }) {
  const [tab, setTab] = useState('facts')
  const [query, setQuery] = useState('')
  const tabs = [
    { id: 'facts', label: 'Fact sheet', icon: Ruler },
    { id: 'geology', label: 'Geology', icon: Layers3 },
    { id: 'water', label: 'Water & poles', icon: Waves },
    { id: 'environment', label: 'Environment', icon: Sun },
    { id: 'gravity', label: 'Gravity', icon: Activity },
    { id: 'tides', label: 'Tides & time', icon: Orbit },
    { id: 'sources', label: 'Sources', icon: Telescope },
    { id: 'catalog', label: 'Records', icon: Radio },
  ]
  const topic = encyclopediaTopics.find((item) => item.id === tab)
  const matchedFeatures = features.filter((feature) => `${feature.name} ${feature.type} ${feature.description}`.toLowerCase().includes(query.toLowerCase())).slice(0, 10)
  const matchedMissions = missions.filter((mission) => `${mission.name} ${mission.agency} ${mission.achievement}`.toLowerCase().includes(query.toLowerCase())).slice(0, 10)
  return <>
    <ModuleHeader eyebrow="06 / SCIENTIFIC COMPENDIUM" title="Field notes" caption="A searchable reference desk for lunar science, missions, and the sources behind this observatory." />
    <label className="search-field"><Search size={15} /><input aria-label="Search field notes" placeholder="Search field notes and records…" value={query} onChange={(event) => setQuery(event.target.value)} />{query && <button aria-label="Clear field-note search" onClick={() => setQuery('')}><X size={14} /></button>}</label>
    <div className="library-tabs">
      {tabs.map((item) => <button key={item.id} className={tab === item.id ? 'active' : ''} onClick={() => setTab(item.id)}><item.icon size={13} />{item.label}</button>)}
    </div>
    <div className="library-content">
      {tab === 'facts' && <FactsTable facts={facts} units={units} />}
      {tab === 'sources' && <SourcePanel manifest={manifest} />}
      {tab === 'catalog' && <div className="record-search-results">
        <div className="fact-section-title"><span>MISSION LOG</span><span>{matchedMissions.length} results</span></div>
        {matchedMissions.map((mission) => <div className="record-search-row" key={mission.name}><strong>{mission.name}</strong><span>{mission.agency} · {mission.status}</span></div>)}
        <div className="fact-section-title"><span>FEATURES</span><span>{matchedFeatures.length} results</span></div>
        {matchedFeatures.map((feature) => <div className="record-search-row" key={feature.name}><strong>{feature.name}</strong><span>{feature.type} · {degrees(feature.longitude)}° / {degrees(feature.latitude)}°</span></div>)}
        {!matchedMissions.length && !matchedFeatures.length && <p className="empty-state">No matching records.</p>}
      </div>}
      {topic && <article className="topic-article"><span className="topic-index">SELENE FIELD NOTE / {String(tabs.findIndex((item) => item.id === tab) + 1).padStart(2, '0')}</span><h3>{topic.title}</h3><p>{topic.body}</p>
        <div className="topic-stat-grid">
          {tab === 'geology' && <><div><strong>{features.length}</strong><span>FEATURES IN THE EXPLORER</span></div><div><strong>~3.8 Gyr</strong><span>ANCIENT ANORTHOSITIC CRUST</span></div></>}
          {tab === 'water' && <><div><strong>PSR</strong><span>PERMANENTLY SHADOWED REGIONS</span></div><div><strong>100 K</strong><span>POLAR COLD-TRAP CONTEXT</span></div></>}
          {tab === 'environment' && <><div><strong>~400 K</strong><span>APPROX. EQUATORIAL DAY MAX</span></div><div><strong>~100 K</strong><span>APPROX. COLD NIGHT MIN</span></div></>}
          {tab === 'gravity' && <><div><strong>1.62 m/s²</strong><span>MEAN SURFACE GRAVITY</span></div><div><strong>J₂</strong><span>NON-SPHERICAL GRAVITY FIELD</span></div></>}
          {tab === 'tides' && <><div><strong>29.53 d</strong><span>MEAN SYNODIC MONTH</span></div><div><strong>3.8 cm/yr</strong><span>MEAN LUNAR RECESSION</span></div></>}
        </div>
        <div className="topic-source"><Sparkles size={14} /><span>Scientific summary · values and caveats are listed in the NASA/NSSDC fact sheet.</span></div>
      </article>}
    </div>
  </>
}

function ModePanel(props: { mode: ObservatoryMode; features: Feature[]; missions: Mission[]; facts: Facts | null; manifest: Manifest | null; ephemeris: LunarEphemeris; clock: Date; units: UnitSystem }) {
  const content = {
    atlas: <AtlasPanel features={props.features} units={props.units} />,
    interior: <InteriorPanel />,
    orbit: <OrbitPanel ephemeris={props.ephemeris} clock={props.clock} units={props.units} />,
    missions: <MissionsPanel missions={props.missions} units={props.units} />,
    physics: <PhysicsPanel />,
    library: <LibraryPanel facts={props.facts} manifest={props.manifest} features={props.features} missions={props.missions} units={props.units} />,
  }[props.mode]
  return <AnimatePresence mode="wait" initial={false}>
    <motion.div key={props.mode} className={`module-scroll mode-${props.mode}`} initial={{ opacity: 0, y: 9 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -7 }} transition={{ duration: 0.22, ease: 'easeOut' }}>
      {content}
    </motion.div>
  </AnimatePresence>
}

function App() {
  const mode = useMoonStore((state) => state.mode)
  const setMode = useMoonStore((state) => state.setMode)
  const units = useMoonStore((state) => state.unitSystem)
  const setUnits = useMoonStore((state) => state.setUnitSystem)
  const quality = useMoonStore((state) => state.quality)
  const setQuality = useMoonStore((state) => state.setQuality)
  const earthshine = useMoonStore((state) => state.earthshine)
  const grid = useMoonStore((state) => state.grid)
  const stats = useMoonStore((state) => state.stats)
  const accessible = useMoonStore((state) => state.accessible)
  const toggle = useMoonStore((state) => state.toggle)
  const home = useMoonStore((state) => state.home)
  const selectedFeature = useMoonStore((state) => state.selectedFeature)
  const selectedMission = useMoonStore((state) => state.selectedMission)
  const [features, setFeatures] = useState<Feature[]>([])
  const [missions, setMissions] = useState<Mission[]>([])
  const [facts, setFacts] = useState<Facts | null>(null)
  const [manifest, setManifest] = useState<Manifest | null>(null)
  const [ephemeris, setEphemeris] = useState<LunarEphemeris>(() => calculateLocalEphemeris())
  const [clock, setClock] = useState(() => new Date())
  const [assetStatus, setAssetStatus] = useState('Calibrating the observatory…')
  const [contextLost, setContextLost] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const activeMode = modes.find((item) => item.id === mode) ?? modes[0]
  const ModeIcon = activeMode.icon

  useEffect(() => {
    let active = true
    const base = import.meta.env.BASE_URL
    Promise.all([
      fetch(`${base}data/lunar-features.json`).then((response) => { if (!response.ok) throw new Error('features'); return response.json() }),
      fetch(`${base}data/missions.json`).then((response) => { if (!response.ok) throw new Error('missions'); return response.json() }),
      fetch(`${base}data/moon-facts.json`).then((response) => { if (!response.ok) throw new Error('facts'); return response.json() }),
      fetch(`${base}data/sources-manifest.json`).then((response) => { if (!response.ok) throw new Error('manifest'); return response.json() }),
    ]).then(([featureData, missionData, factsData, sourceData]) => {
      if (!active) return
      setFeatures(featureData.features)
      setMissions(missionData.missions)
      setFacts(factsData)
      setManifest(sourceData)
      setAssetStatus('Scientific catalogs ready')
    }).catch((error: unknown) => {
      console.error('SELENE catalog load failed:', error)
      setAssetStatus('Catalog unavailable · 3D view remains active')
    })
    const timer = window.setInterval(() => setClock(new Date()), 1000)
    const interval = window.setInterval(() => {
      void getLunarEphemeris().then((reading) => { if (active) setEphemeris(reading) })
    }, 60_000)
    void getLunarEphemeris().then((reading) => { if (active) setEphemeris(reading) })
    const timeout = window.setTimeout(() => setLoading(false), 1900)
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mediaQuery.matches && !useMoonStore.getState().accessible) useMoonStore.getState().toggle('accessible')
    return () => {
      active = false
      window.clearInterval(timer)
      window.clearInterval(interval)
      window.clearTimeout(timeout)
    }
  }, [])

  useEffect(() => {
    const stop = window.setInterval(() => {
      const state = useMoonStore.getState()
      if (state.orbitPlaying) state.setOrbitDay(((state.orbitDay + 0.02 * state.orbitSpeed + 29.53) % 59.06) - 29.53)
    }, 50)
    return () => window.clearInterval(stop)
  }, [])

  useEffect(() => {
    if (assetStatus.includes('ready') || assetStatus.includes('maps')) {
      const timeout = window.setTimeout(() => setLoading(false), 450)
      return () => window.clearTimeout(timeout)
    }
  }, [assetStatus])

  const metricDistance = useMemo(() => km(ephemeris.distanceKm, units, 0), [ephemeris.distanceKm, units])
  const statusTone = ephemeris.source.includes('JPL') ? 'green' : 'amber'

  return <main className={`observatory ${accessible ? 'readable-mode' : ''}`} aria-label="SELENE lunar observatory">
    <div className="scene-stage" aria-label="Interactive 3D lunar scene">
      <LunarScene features={features} missions={missions} onAssetStatus={setAssetStatus} onContextStatus={setContextLost} />
    </div>
    <header className="topbar">
      <button className="brand-lockup" aria-label="Return to SELENE home view" onClick={home}>
        <span className="brand-mark"><span /></span>
        <span className="brand-copy"><strong>SELENE</strong><small>3D LUNAR OBSERVATORY</small></span>
      </button>
      <span className="header-divider" />
      <div className="mission-clock"><span className="clock-asterisk">✳</span><span>{localClock(clock)} <i>UTC</i></span><small>MISSION ELAPSED / {ephemeris.ageDays.toFixed(1)} DAYS</small></div>
      <div className="topbar-right">
        <DataPill tone={statusTone}>{ephemeris.source.includes('JPL') ? 'JPL + MEEUS' : 'LOCAL EPHEMERIS'}</DataPill>
        <div className="telemetry-chip"><span><Moon size={13} /> PHASE</span><strong>{ephemeris.phase}</strong></div>
        <div className="telemetry-chip distance-chip"><span><LocateFixed size={13} /> RANGE</span><strong>{metricDistance}</strong></div>
        <button className={`settings-button ${settingsOpen ? 'active' : ''}`} aria-expanded={settingsOpen} onClick={() => setSettingsOpen((open) => !open)}><SlidersHorizontal size={15} /><span>Settings</span><ChevronDown size={13} /></button>
      </div>
    </header>

    {settingsOpen && <GlassPanel className="settings-popover">
      <div className="settings-title"><span>OBSERVATORY CONTROLS</span><button aria-label="Close settings" onClick={() => setSettingsOpen(false)}><X size={14} /></button></div>
      <label className="setting-row"><span><Gauge size={14} />Quality tier</span><select aria-label="Quality tier" value={quality} onChange={(event) => setQuality(event.target.value as QualityTier)}><option value="auto">Auto</option><option value="performance">Performance</option><option value="ultra">Ultra</option></select></label>
      <button className="setting-row" onClick={() => toggle('earthshine')}><span><Sun size={14} />Earthshine</span><span className={`switch ${earthshine ? 'checked' : ''}`} /></button>
      <button className="setting-row" onClick={() => setUnits(units === 'metric' ? 'imperial' : 'metric')}><span><Ruler size={14} />Unit system</span><strong className="setting-value">{units === 'metric' ? 'Metric' : 'Imperial'}</strong></button>
      <button className="setting-row" onClick={() => toggle('grid')}><span><Compass size={14} />Geodesic grid</span><span className={`switch ${grid ? 'checked' : ''}`} /></button>
      <button className="setting-row" onClick={() => toggle('stats')}><span><Activity size={14} />Stats HUD</span><span className={`switch ${stats ? 'checked' : ''}`} /></button>
      <button className="setting-row" onClick={() => toggle('accessible')}><span><BookOpen size={14} />Readable / reduced motion</span><span className={`switch ${accessible ? 'checked' : ''}`} /></button>
      <button className="setting-home" onClick={() => { home(); setSettingsOpen(false) }}><RotateCcw size={14} />Reset camera · home view</button>
    </GlassPanel>}

    <div className="scene-headline">
      <div className="headline-kicker"><span className="eyebrow">{activeMode.eyebrow}</span><span className="heading-rule" /></div>
      <h1>{mode === 'atlas' ? <>The Moon,<br /><em>in full dimension.</em></> : activeMode.label}</h1>
      <p>{mode === 'atlas' ? 'A living atlas of our nearest celestial neighbor.' : activeMode.description}</p>
    </div>

    <nav className={`mode-rail ${mobileMenuOpen ? 'expanded' : ''}`} aria-label="Observatory modules">
      <div className="rail-caption">OBSERVATORY / <span>MODULES</span></div>
      <button className="mobile-menu-toggle" aria-label={mobileMenuOpen ? 'Close module list' : 'Open module list'} onClick={() => setMobileMenuOpen((open) => !open)}>{mobileMenuOpen ? <X size={16} /> : <ChevronDown size={16} />}</button>
      {modes.map((item, index) => <button key={item.id} className={`rail-item ${mode === item.id ? 'active' : ''}`} onClick={() => { setMode(item.id); setMobileMenuOpen(false) }} aria-current={mode === item.id ? 'page' : undefined}>
        <span className="rail-index">0{index + 1}</span><item.icon size={17} strokeWidth={1.7} /><span className="rail-label">{item.label}</span><span className="rail-description">{item.description}</span>
      </button>)}
      <div className="rail-footer"><span className="live-dot" /> SYSTEM NOMINAL <span>v1.0</span></div>
    </nav>

    <div className="scene-hints">
      <span><span className="mouse-glyph">⟲</span> DRAG TO ORBIT</span><span className="hint-separator" /><span>SCROLL TO APPROACH</span>
      {grid && <DataPill>GRID ACTIVE</DataPill>}
    </div>

    <aside className="module-panel" aria-label={`${activeMode.label} controls`}>
      <div className="panel-chrome"><span className="panel-dots"><i /><i /><i /></span><span className="panel-mode"><ModeIcon size={12} /> {activeMode.label.toUpperCase()}</span><button aria-label="Close selected target" onClick={() => { useMoonStore.getState().selectFeature(null); useMoonStore.getState().selectMission(null) }}><X size={14} /></button></div>
      <ModePanel mode={mode} features={features} missions={missions} facts={facts} manifest={manifest} ephemeris={ephemeris} clock={clock} units={units} />
      <div className="panel-bottomline"><span>SELENE / FIELD SYSTEM</span><span><span className="mini-signal" /> SYNCED</span></div>
    </aside>

    <div className="corner-readout">
      <span>IAU EAST</span><i /><span>PLANETOCENTRIC</span>
      <div className="compass-glyph"><span>N</span><div /><i /></div>
    </div>

    <footer className="status-bar">
      <div className="status-left"><span className="live-dot" />{assetStatus}<span className="status-divider">/</span><span className="asset-credits">LROC WAC · LOLA · NASA/GSFC</span></div>
      <div className="status-right"><span>{features.length} FEATURES</span><i />{missions.length} MISSIONS<i />{units.toUpperCase()}<i />{selectedFeature?.name ?? selectedMission?.name ?? 'HOME VIEW'}</div>
    </footer>

    {contextLost && <div role="alert" className="context-banner"><Radio size={15} /><span>Graphics context interrupted. The data console remains available while the 3D renderer recovers.</span><button onClick={() => setContextLost(false)}>Dismiss</button></div>}
    <div className="readable-shortcut" aria-hidden="true"><BookOpen size={12} /> READABLE MODE {accessible ? 'ON' : 'OFF'}</div>
    {loading && <div className="loading-screen" role="status" aria-live="polite">
      <div className="loader-orbit"><span /><i /><b /></div>
      <strong>SELENE</strong><span className="loading-caption">CALIBRATING THE OBSERVATORY</span><small>{assetStatus}</small>
      <div className="loading-track"><i /></div>
    </div>}
  </main>
}

export default App
