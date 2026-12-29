import { create } from 'zustand'

export type ObservatoryMode = 'atlas' | 'interior' | 'orbit' | 'missions' | 'physics' | 'library'
export type Visualization = 'natural' | 'elevation' | 'thermal' | 'gravity' | 'south-pole'
export type UnitSystem = 'metric' | 'imperial'
export type QualityTier = 'auto' | 'performance' | 'ultra'
export type Feature = {
  name: string
  longitude: number
  latitude: number
  diameterKm: number
  type: string
  description: string
}
export type Mission = {
  name: string
  agency: string
  launchDate: string | null
  type: string
  status: string
  achievement: string
  longitude: number | null
  latitude: number | null
  coordinateUnits: string
  reference: string
}

type MoonState = {
  mode: ObservatoryMode
  visualization: Visualization
  unitSystem: UnitSystem
  quality: QualityTier
  earthshine: boolean
  grid: boolean
  stats: boolean
  accessible: boolean
  selectedFeature: Feature | null
  selectedMission: Mission | null
  interiorLayer: string
  cutaway: number
  quakeKey: number
  orbitDay: number
  orbitPlaying: boolean
  orbitSpeed: number
  exaggeratedLibration: boolean
  tidalVectors: boolean
  lab: 'gravity' | 'ranging' | 'formation'
  rangeDistance: number
  formationStage: number
  homeTick: number
  setMode: (mode: ObservatoryMode) => void
  setVisualization: (visualization: Visualization) => void
  setUnitSystem: (unitSystem: UnitSystem) => void
  setQuality: (quality: QualityTier) => void
  toggle: (key: 'earthshine' | 'grid' | 'stats' | 'accessible' | 'orbitPlaying' | 'exaggeratedLibration' | 'tidalVectors') => void
  selectFeature: (feature: Feature | null) => void
  selectMission: (mission: Mission | null) => void
  setInteriorLayer: (layer: string) => void
  setCutaway: (value: number) => void
  triggerQuake: () => void
  setOrbitDay: (value: number) => void
  setOrbitSpeed: (value: number) => void
  setLab: (lab: 'gravity' | 'ranging' | 'formation') => void
  setRangeDistance: (value: number) => void
  setFormationStage: (value: number) => void
  home: () => void
}

export const useMoonStore = create<MoonState>((set) => ({
  mode: 'atlas',
  visualization: 'natural',
  unitSystem: 'metric',
  quality: 'auto',
  earthshine: true,
  grid: false,
  stats: false,
  accessible: false,
  selectedFeature: null,
  selectedMission: null,
  interiorLayer: 'Crust',
  cutaway: 0.37,
  quakeKey: 0,
  orbitDay: 0,
  orbitPlaying: false,
  orbitSpeed: 1,
  exaggeratedLibration: false,
  tidalVectors: false,
  lab: 'gravity',
  rangeDistance: 384400,
  formationStage: 0,
  homeTick: 0,
  setMode: (mode) => set({ mode, selectedFeature: null, selectedMission: null }),
  setVisualization: (visualization) => set({ visualization }),
  setUnitSystem: (unitSystem) => set({ unitSystem }),
  setQuality: (quality) => set({ quality }),
  toggle: (key) => set((state) => ({ [key]: !state[key] })),
  selectFeature: (selectedFeature) => set({ selectedFeature, selectedMission: null }),
  selectMission: (selectedMission) => set({ selectedMission, selectedFeature: null }),
  setInteriorLayer: (interiorLayer) => set({ interiorLayer }),
  setCutaway: (cutaway) => set({ cutaway }),
  triggerQuake: () => set((state) => ({ quakeKey: state.quakeKey + 1 })),
  setOrbitDay: (orbitDay) => set({ orbitDay }),
  setOrbitSpeed: (orbitSpeed) => set({ orbitSpeed }),
  setLab: (lab) => set({ lab }),
  setRangeDistance: (rangeDistance) => set({ rangeDistance }),
  setFormationStage: (formationStage) => set({ formationStage }),
  home: () => set((state) => ({ mode: 'atlas', visualization: 'natural', selectedFeature: null, selectedMission: null, homeTick: state.homeTick + 1 })),
}))
