import { Html, Line, OrbitControls, StatsGl } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { useMoonStore, type Feature, type Mission } from '../store/useMoonStore'
import { createProceduralLunarMaps } from './proceduralTextures'
import { ApolloLM } from './models/ApolloLM'
import { AstronautJumpScale } from './models/AstronautJumpScale'
import { EarthModel } from './models/EarthModel'
import { LunarRover } from './models/LunarRover'
import { OrbitalProbe } from './models/OrbitalProbe'
import { SunModel } from './models/SunModel'

const MOON_RADIUS = 1.43
const particleMatrix = new THREE.Matrix4()
const particlePosition = new THREE.Vector3()
const particleQuaternion = new THREE.Quaternion()
const particleScale = new THREE.Vector3()

const vertexShader = `
  varying vec3 vNormalLocal;
  varying vec3 vPositionLocal;
  void main() {
    vNormalLocal = normalize(normal);
    vPositionLocal = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = `
  uniform float uMode;
  varying vec3 vNormalLocal;
  varying vec3 vPositionLocal;
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
                   mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                   mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  void main() {
    vec3 n = normalize(vPositionLocal);
    float terrain = noise(n * 20.0) * 0.45 + noise(n * 68.0) * 0.16 + 0.36;
    vec3 c = vec3(0.0);
    if (uMode < 1.5) {
      c = mix(vec3(0.075,0.08,0.30), vec3(0.07,0.53,0.62), smoothstep(0.28,0.46,terrain));
      c = mix(c, vec3(0.27,0.66,0.42), smoothstep(0.47,0.6,terrain));
      c = mix(c, vec3(0.94,0.59,0.22), smoothstep(0.62,0.75,terrain));
      c = mix(c, vec3(0.95,0.91,0.78), smoothstep(0.79,0.89,terrain));
    } else if (uMode < 2.5) {
      float day = dot(n, normalize(vec3(0.82,0.34,0.48)));
      c = mix(vec3(0.07,0.11,0.34), vec3(0.98,0.29,0.07), smoothstep(-0.15,0.68,day));
      c = mix(c, vec3(1.0,0.78,0.32), smoothstep(0.72,0.95,day));
      if (abs(n.y) > 0.88 && day < 0.25) c = vec3(0.035,0.11,0.25);
    } else if (uMode < 3.5) {
      float mascon = sin(atan(n.z,n.x) * 7.0 + n.y * 11.0) * 0.5 + 0.5;
      c = mix(vec3(0.1,0.42,0.72), vec3(0.92,0.2,0.3), smoothstep(0.43,0.76,mascon + terrain * 0.15));
    } else {
      float polar = smoothstep(0.68,0.93,-n.y);
      float ridge = noise(n * 16.0);
      c = mix(vec3(0.025,0.08,0.18), vec3(0.92,0.7,0.34), smoothstep(0.45,0.72,ridge) * (1.0-polar));
      c = mix(c, vec3(0.035,0.2,0.36), polar * 0.78);
    }
    gl_FragColor = vec4(c, 0.57);
  }
`

function geoPoint(longitude: number, latitude: number, radius: number) {
  const lon = THREE.MathUtils.degToRad(longitude)
  const lat = THREE.MathUtils.degToRad(latitude)
  return new THREE.Vector3(
    radius * Math.cos(lat) * Math.cos(lon),
    radius * Math.sin(lat),
    radius * Math.cos(lat) * Math.sin(lon),
  )
}

function orbitPoint(angle: number, radius: number, inclination = 0) {
  return new THREE.Vector3(
    Math.cos(angle) * radius,
    Math.sin(angle) * Math.sin(inclination) * radius,
    Math.sin(angle) * Math.cos(inclination) * radius,
  )
}

function Starfield() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const stars = useMemo(() => Array.from({ length: 1900 }, (_, index) => {
    const seed = index * 12.9898 + 78.233
    const random = (n: number) => {
      const value = Math.sin(seed * n) * 43758.5453
      return value - Math.floor(value)
    }
    const theta = random(1) * Math.PI * 2
    const y = random(2) * 2 - 1
    const radius = 13 + random(3) * 17
    return {
      position: new THREE.Vector3(Math.sqrt(1 - y * y) * Math.cos(theta) * radius, y * radius, Math.sqrt(1 - y * y) * Math.sin(theta) * radius),
      size: 0.008 + random(4) * 0.026,
    }
  }), [])
  useEffect(() => {
    if (!ref.current) return
    stars.forEach((star, index) => {
      particleMatrix.makeScale(star.size, star.size, star.size)
      particleMatrix.setPosition(star.position)
      ref.current?.setMatrixAt(index, particleMatrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  }, [stars])
  return <instancedMesh ref={ref} args={[undefined, undefined, stars.length]}>
    <icosahedronGeometry args={[1, 0]} />
    <meshBasicMaterial color="#c6d9fc" transparent opacity={0.78} />
  </instancedMesh>
}

function LunarCoordinates({ features, onSelect }: { features: Feature[]; onSelect: (feature: Feature) => void }) {
  const gridLines = useMemo(() => {
    const lines: THREE.Vector3[][] = []
    for (const latitude of [-60, -30, 0, 30, 60]) {
      lines.push(Array.from({ length: 73 }, (_, i) => geoPoint(i * 5 - 180, latitude, MOON_RADIUS * 1.006)))
    }
    for (const longitude of [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150, 180]) {
      lines.push(Array.from({ length: 37 }, (_, i) => geoPoint(longitude, i * 5 - 90, MOON_RADIUS * 1.006)))
    }
    return lines
  }, [])
  return <>
    {gridLines.map((points, index) => <Line key={index} points={points} color="#68c7ed" transparent opacity={0.18} lineWidth={0.7} />)}
    {features.slice(0, 70).map((feature) => {
      const point = geoPoint(feature.longitude, feature.latitude, MOON_RADIUS * 1.014)
      return <mesh key={feature.name} position={point} onClick={(event) => { event.stopPropagation(); onSelect(feature) }} onPointerOver={(event) => { event.stopPropagation(); document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = '' }}>
        <sphereGeometry args={[0.022, 12, 10]} />
        <meshBasicMaterial color={feature.type === 'mare' ? '#60d7e9' : feature.type.includes('mountain') ? '#f5b960' : '#f5f2e8'} />
        <pointLight color="#67c9f5" intensity={0.2} distance={0.35} />
      </mesh>
    })}
  </>
}

function TextureMoon({ ready }: { ready: (label: string) => void }) {
  const [maps, setMaps] = useState<{ color?: THREE.Texture; height?: THREE.Texture; normal?: THREE.Texture; roughness?: THREE.Texture } | null>(null)
  const selectedFeature = useMoonStore((state) => state.selectedFeature)
  const visualization = useMoonStore((state) => state.visualization)
  const earthshine = useMoonStore((state) => state.earthshine)
  const quality = useMoonStore((state) => state.quality)
  const segments = quality === 'performance' ? 96 : quality === 'ultra' ? 256 : 160
  const geometry = useMemo(() => new THREE.SphereGeometry(MOON_RADIUS, segments, Math.floor(segments * 0.68)), [segments])
  const overlay = useMemo(() => {
    const modes = { elevation: 1, thermal: 2, gravity: 3, 'south-pole': 4 }
    if (visualization === 'natural') return null
    return new THREE.ShaderMaterial({
      uniforms: { uMode: { value: modes[visualization] } },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
    })
  }, [visualization])

  useEffect(() => () => {
    geometry.dispose()
    overlay?.dispose()
  }, [geometry, overlay])

  useEffect(() => () => {
    maps?.color?.dispose()
    maps?.height?.dispose()
    maps?.normal?.dispose()
    maps?.roughness?.dispose()
  }, [maps])

  useEffect(() => {
    let active = true
    const base = import.meta.env.BASE_URL
    const loader = new THREE.TextureLoader()
    ready('Loading NASA LROC color and LOLA elevation maps…')
    Promise.allSettled([
      loader.loadAsync(`${base}textures/moon-albedo.jpg`),
      loader.loadAsync(`${base}textures/moon-elevation.jpg`),
    ]).then((results) => {
      if (!active) {
        results.forEach((result) => { if (result.status === 'fulfilled') result.value.dispose() })
        return
      }
      const colorResult = results[0]
      const heightResult = results[1]
      if (colorResult.status === 'fulfilled' && heightResult.status === 'fulfilled') {
        colorResult.value.colorSpace = THREE.SRGBColorSpace
        heightResult.value.colorSpace = THREE.NoColorSpace
        colorResult.value.anisotropy = 8
        heightResult.value.anisotropy = 8
        const companions = createProceduralLunarMaps(1024, 512)
        setMaps({ color: colorResult.value, height: heightResult.value, normal: companions.normal, roughness: companions.roughness })
        ready('NASA LROC + LOLA maps · procedural normal and roughness')
      } else {
        const fallback = createProceduralLunarMaps()
        const color = colorResult.status === 'fulfilled' ? colorResult.value : fallback.color
        const height = heightResult.status === 'fulfilled' ? heightResult.value : fallback.height
        color.colorSpace = THREE.SRGBColorSpace
        setMaps({ color, height, normal: fallback.normal, roughness: fallback.roughness })
        ready(colorResult.status === 'fulfilled' || heightResult.status === 'fulfilled' ? 'NASA maps + procedural companion maps' : 'Procedural lunar maps')
      }
    })
    return () => {
      active = false
    }
  }, [ready])

  return <group rotation-y={-Math.PI / 2}>
    <mesh geometry={geometry} castShadow receiveShadow rotation-x={visualization === 'south-pole' ? Math.PI * 0.93 : 0}>
      <meshStandardMaterial
        color="#bbb9b3"
        map={maps?.color}
        displacementMap={maps?.height}
        displacementScale={maps?.height ? 0.035 : 0.012}
        displacementBias={maps?.height ? -0.017 : 0}
        normalMap={maps?.normal}
        roughnessMap={maps?.roughness}
        roughness={0.94}
        metalness={0.025}
        bumpMap={maps?.height}
        bumpScale={0.018}
      />
    </mesh>
    {overlay && <mesh geometry={geometry} scale={1.004} material={overlay} rotation-x={visualization === 'south-pole' ? Math.PI * 0.93 : 0} />}
    {earthshine && <pointLight position={[-4, -2.2, -2.8]} color="#94bfff" intensity={0.18} distance={8} decay={2} />}
    {selectedFeature && <mesh position={geoPoint(selectedFeature.longitude, selectedFeature.latitude, MOON_RADIUS * 1.025)}>
      <torusGeometry args={[0.07 + Math.min(selectedFeature.diameterKm / 900, 0.17), 0.009, 8, 48]} />
      <meshBasicMaterial color="#ffca72" transparent opacity={0.85} />
    </mesh>}
  </group>
}

function SurfaceFeatures({ features }: { features: Feature[] }) {
  const grid = useMoonStore((state) => state.grid)
  const selectFeature = useMoonStore((state) => state.selectFeature)
  if (!grid) return null
  return <group rotation-y={-Math.PI / 2}><LunarCoordinates features={features} onSelect={selectFeature} /></group>
}

function Interior({ cutaway, layer, quakeKey }: { cutaway: number; layer: string; quakeKey: number }) {
  const shellRadii = [1.43, 1.36, 0.96, 0.57, 0.31]
  const shellColors = ['#d7c7a2', '#9d6852', '#d27455', '#ea9a64', '#f4c985']
  const shellNames = ['Crust', 'Silicate mantle', 'Partial-melt zone', 'Fluid outer iron core', 'Solid inner iron core']
  const wave = useRef<THREE.Mesh>(null)
  const waveMaterial = useRef<THREE.MeshBasicMaterial>(null)
  const elapsed = useRef(0)
  const lastQuake = useRef(quakeKey)
  const reduced = useMoonStore((state) => state.accessible)
  useFrame((_, delta) => {
    if (quakeKey !== lastQuake.current) {
      lastQuake.current = quakeKey
      elapsed.current = 0
    }
    if (elapsed.current < 4.5 && !reduced) {
      elapsed.current += delta
      if (wave.current && waveMaterial.current) {
        const progress = elapsed.current / 4.5
        wave.current.scale.setScalar(0.2 + progress * 0.95)
        waveMaterial.current.opacity = Math.max(0, (1 - progress) * 0.72)
      }
    }
  })
  const phiStart = Math.PI * (0.18 + (cutaway - 0.37) * 0.55)
  const phiLength = Math.PI * (1.55 - cutaway * 0.34)
  return <group>
    {shellRadii.map((radius, index) => <mesh key={radius} rotation-y={-Math.PI / 2}>
      <sphereGeometry args={[radius, 64, 48, phiStart, phiLength]} />
      <meshStandardMaterial
        color={shellColors[index]}
        roughness={0.7 - index * 0.08}
        metalness={index > 2 ? 0.22 : 0.04}
        transparent
        opacity={layer === shellNames[index] ? 0.94 : 0.75}
        side={THREE.DoubleSide}
        emissive={layer === shellNames[index] ? shellColors[index] : '#000000'}
        emissiveIntensity={layer === shellNames[index] ? 0.2 : 0}
      />
    </mesh>)}
    <mesh ref={wave} position={[0.15, 0.24, 0.2]} rotation-x={Math.PI / 2}>
      <torusGeometry args={[1, 0.012, 8, 96]} />
      <meshBasicMaterial ref={waveMaterial} color="#7ae5ff" transparent opacity={0} />
    </mesh>
    <Html position={[0.1, 0.7, 0.55]} distanceFactor={8} center>
      <div className="scene-tag"><span className="live-dot" /> 2,900 km · core–mantle boundary</div>
    </Html>
  </group>
}

function OrbitalArchitecture({ distance = 3.1 }: { distance?: number }) {
  const phaseDay = useMoonStore((state) => state.orbitDay)
  const exaggeratedLibration = useMoonStore((state) => state.exaggeratedLibration)
  const inclination = THREE.MathUtils.degToRad(5.145)
  const ringPoints = useMemo(() => Array.from({ length: 160 }, (_, index) => orbitPoint((index / 160) * Math.PI * 2, distance, inclination)), [distance, inclination])
  const eclipticPoints = useMemo(() => Array.from({ length: 160 }, (_, index) => orbitPoint((index / 160) * Math.PI * 2, distance * 1.08)), [distance])
  const libration = Math.sin((phaseDay / 27.55455) * Math.PI * 2) * 0.06 * (exaggeratedLibration ? 3 : 1)
  const moonPoint = orbitPoint((phaseDay / 29.530589) * Math.PI * 2 + libration, distance, inclination)
  const earthAngle = Math.PI + ((phaseDay / 29.530589) * Math.PI * 2)
  const earthPoint = new THREE.Vector3(Math.cos(earthAngle) * 4.6, Math.sin(earthAngle) * 0.18, Math.sin(earthAngle) * 4.6)
  return <>
    <Line points={eclipticPoints} color="#83a6ce" transparent opacity={0.2} lineWidth={0.8} />
    <Line points={ringPoints} color="#55c9e8" transparent opacity={0.7} lineWidth={1.4} />
    <mesh position={moonPoint}>
      <sphereGeometry args={[0.1, 20, 14]} />
      <meshBasicMaterial color="#90f0ff" />
    </mesh>
    <group position={earthPoint}><EarthModel radius={0.45} /></group>
    {[0, Math.PI].map((angle) => {
      const nodePoint = orbitPoint(angle, distance, 0)
      return <mesh key={angle} position={nodePoint}>
        <octahedronGeometry args={[0.095, 0]} />
        <meshBasicMaterial color="#ffbe72" />
      </mesh>
    })}
    {[-1, 1].map((sign) => <Line key={sign} points={[new THREE.Vector3(0, 0, 0), new THREE.Vector3(sign * 1.12, sign * 0.34, 0)]} color="#73d9fd" lineWidth={1.2} transparent opacity={0.55} />)}
  </>
}

function EclipseCones() {
  const day = useMoonStore((state) => state.orbitDay)
  const phase = ((day % 29.530589) + 29.530589) % 29.530589
  const newMoon = phase < 0.48 || phase > 29.05
  const fullMoon = Math.abs(phase - 14.7653) < 0.5
  if (!newMoon && !fullMoon) return null
  const conePosition: [number, number, number] = newMoon ? [-2.05, 0, 0] : [2.4, 0, 0]
  return <group position={conePosition} rotation-z={Math.PI / 2}>
    <mesh>
      <coneGeometry args={[newMoon ? 0.22 : 0.34, newMoon ? 4.1 : 4.8, 24, 1, true]} />
      <meshBasicMaterial color="#456f9d" transparent opacity={0.16} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
    <mesh>
      <coneGeometry args={[newMoon ? 0.075 : 0.12, newMoon ? 2.8 : 3.2, 24, 1, true]} />
      <meshBasicMaterial color="#101b2c" transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
    <Html position={[0, 0.28, 0.12]} center distanceFactor={10}><div className="scene-tag">{newMoon ? 'SCHEMATIC LUNAR SHADOW' : 'SCHEMATIC EARTH UMBRA'}</div></Html>
  </group>
}

function TidalVectors() {
  const enabled = useMoonStore((state) => state.tidalVectors)
  const day = useMoonStore((state) => state.orbitDay)
  if (!enabled) return null
  const earthAngle = Math.PI + ((day / 29.530589) * Math.PI * 2)
  const earth = new THREE.Vector3(Math.cos(earthAngle) * 4.6, Math.sin(earthAngle) * 0.18, Math.sin(earthAngle) * 4.6)
  const bulge = new THREE.Vector3(earth.x < 0 ? 1 : -1, 0, 0)
  const start = earth.clone().add(bulge.clone().multiplyScalar(0.52))
  const end = start.clone().add(bulge.clone().multiplyScalar(1.05))
  const ahead = end.clone().add(new THREE.Vector3(0, 0.22, 0.18))
  return <>
    <mesh position={earth}><sphereGeometry args={[0.61, 28, 22]} /><meshBasicMaterial color="#398ac0" transparent opacity={0.085} /></mesh>
    <Line points={[start, end]} color="#71e0cb" lineWidth={2} transparent opacity={0.8} />
    <Line points={[end, ahead]} color="#f0be74" lineWidth={1.4} transparent opacity={0.78} />
    <mesh position={end} rotation-z={earth.x < 0 ? -Math.PI / 2 : Math.PI / 2}><coneGeometry args={[0.06, 0.16, 8]} /><meshBasicMaterial color="#71e0cb" /></mesh>
    <Html position={[earth.x * 0.48, 0.68, 0.1]} center distanceFactor={10}><div className="scene-tag">TIDAL TORQUE · +3.8 cm/yr</div></Html>
  </>
}

function MissionRing({ missions }: { missions: Mission[] }) {
  const timeline = missions.filter((mission) => mission.launchDate)
  return <>
    {[1.95, 2.14, 2.34].map((radius, index) => <mesh key={radius} rotation-x={Math.PI / 2 + index * 0.17} rotation-y={index * 0.28}>
      <torusGeometry args={[radius, 0.008, 6, 160]} />
      <meshBasicMaterial color={index === 0 ? '#3d92ae' : index === 1 ? '#d9a760' : '#8b94a7'} transparent opacity={0.3} />
    </mesh>)}
    {timeline.slice(0, 44).map((mission, index) => {
      const year = Number(mission.launchDate?.slice(0, 4) ?? 1960)
      const angle = ((year - 1959) / (2025 - 1959)) * Math.PI * 1.82 - Math.PI * 0.91 + index * 0.009
      const radius = 2.15 + (index % 2) * 0.16
      const point = orbitPoint(angle, radius, 0.12 + (index % 3) * 0.04)
      return <mesh key={mission.name} position={point}>
        <sphereGeometry args={[mission.status === 'Planned' ? 0.028 : 0.019, 8, 6]} />
        <meshBasicMaterial color={mission.status === 'Planned' ? '#ffb971' : mission.status === 'Active' ? '#70def3' : '#b9c9de'} />
      </mesh>
    })}
    {timeline.length > 0 && <Html position={[0, 2.65, 0]} center>
      <div className="scene-tag">1959 <span className="tag-rule" /> 2026 · Lunar mission chronology</div>
    </Html>}
  </>
}

function DebrisBelt({ stage }: { stage: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const positions = useMemo(() => Array.from({ length: 240 }, (_, index) => {
    const a = index * 2.399963
    const r = 0.82 + ((Math.sin(index * 19.19) + 1) / 2) * 0.65
    return new THREE.Vector3(Math.cos(a) * r, Math.sin(index * 7.7) * 0.23, Math.sin(a) * r)
  }), [])
  useEffect(() => {
    if (!ref.current) return
    positions.forEach((position, index) => {
      const size = 0.014 + (index % 7) * 0.004
      particlePosition.copy(position)
      particleScale.set(size, size * (0.6 + (index % 4) * 0.2), size)
      particleQuaternion.setFromEuler(new THREE.Euler(index * 0.17, index * 0.32, index * 0.11))
      particleMatrix.compose(particlePosition, particleQuaternion, particleScale)
      ref.current?.setMatrixAt(index, particleMatrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  }, [positions])
  return <instancedMesh ref={ref} args={[undefined, undefined, positions.length]} visible={stage === 2 || stage === 3}>
    <dodecahedronGeometry args={[1, 0]} />
    <meshStandardMaterial color="#d8794c" emissive="#ce4621" emissiveIntensity={stage === 2 ? 0.8 : 0.25} roughness={0.82} />
  </instancedMesh>
}

function LaserPackets({ distance }: { distance: number }) {
  const packet = useRef<THREE.Group>(null)
  const elapsed = useRef(0)
  useFrame((_, delta) => {
    elapsed.current += delta
    if (!packet.current) return
    const span = 2.5 + ((distance - 356500) / 50200) * 0.8
    const roundTrip = (distance * 2) / 299792.458
    const progress = (elapsed.current % roundTrip) / roundTrip
    const reflectorX = -1.43
    packet.current.position.x = progress < 0.5
      ? -span + progress * 2 * (span + reflectorX)
      : reflectorX - (progress - 0.5) * 2 * (span + reflectorX)
  })
  const span = 2.5 + ((distance - 356500) / 50200) * 0.8
  return <>
    <Line points={[new THREE.Vector3(-span, 0, 0), new THREE.Vector3(-1.43, 0, 0)]} color="#5cf1c4" lineWidth={1.8} transparent opacity={0.63} />
    <group ref={packet} position={[-span, 0, 0]}>
      <mesh>
        <sphereGeometry args={[0.055, 12, 8]} />
        <meshBasicMaterial color="#9dffe2" />
      </mesh>
      <pointLight color="#53ffcb" intensity={0.75} distance={0.7} />
    </group>
  </>
}

function Autopilot({ controls }: { controls: React.RefObject<OrbitControlsImpl | null> }) {
  const camera = useThree((state) => state.camera)
  const selectedFeature = useMoonStore((state) => state.selectedFeature)
  const selectedMission = useMoonStore((state) => state.selectedMission)
  const mode = useMoonStore((state) => state.mode)
  const homeTick = useMoonStore((state) => state.homeTick)
  const visualization = useMoonStore((state) => state.visualization)
  const active = useRef(true)
  const targetPosition = useRef(new THREE.Vector3(3.45, 1.28, 4.1))
  const targetLook = useRef(new THREE.Vector3(0, 0, 0))
  const previous = useRef<string>('')

  useEffect(() => {
    const key = `${selectedFeature?.name ?? ''}:${selectedMission?.name ?? ''}:${mode}:${homeTick}:${visualization}`
    if (previous.current === key) return
    previous.current = key
    if (selectedFeature || (selectedMission?.longitude !== null && selectedMission?.longitude !== undefined && selectedMission.latitude !== null)) {
      const coordinate = selectedFeature ?? {
        longitude: selectedMission!.longitude!,
        latitude: selectedMission!.latitude!,
      }
      const point = geoPoint(coordinate.longitude, coordinate.latitude, 1)
      point.applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2).normalize()
      targetLook.current.copy(point).multiplyScalar(MOON_RADIUS * 0.78)
      targetPosition.current.copy(point).multiplyScalar(MOON_RADIUS * 2.4)
      targetPosition.current.y += coordinate.latitude < -45 ? -0.35 : 0.32
    } else if (visualization === 'south-pole') {
      targetLook.current.set(0, -0.9, 0)
      targetPosition.current.set(0.25, -3.9, 2.0)
    } else if (mode === 'orbit') {
      targetLook.current.set(-0.6, 0, 0)
      targetPosition.current.set(0, 2.5, 6.2)
    } else {
      targetLook.current.set(0, 0, 0)
      targetPosition.current.set(3.45, 1.28, 4.1)
    }
    active.current = true
  }, [selectedFeature, selectedMission, mode, homeTick, visualization])

  useFrame((_, delta) => {
    if (!active.current) return
    const easing = 1 - Math.exp(-delta * 2.3)
    camera.position.lerp(targetPosition.current, easing)
    controls.current?.target.lerp(targetLook.current, easing)
    controls.current?.update()
    if (camera.position.distanceTo(targetPosition.current) < 0.025) active.current = false
  })

  return <OrbitControls
    ref={controls}
    enableDamping
    dampingFactor={0.075}
    minDistance={1.95}
    maxDistance={11}
    rotateSpeed={0.5}
    zoomSpeed={0.72}
    onStart={() => { active.current = false }}
    makeDefault
  />
}

export class SceneErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: Error) { console.error('SELENE 3D scene failed:', error) }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

function World({ features, missions, onAssetStatus, onContextStatus }: {
  features: Feature[]
  missions: Mission[]
  onAssetStatus: (label: string) => void
  onContextStatus: (lost: boolean) => void
}) {
  const mode = useMoonStore((state) => state.mode)
  const quality = useMoonStore((state) => state.quality)
  const interiorLayer = useMoonStore((state) => state.interiorLayer)
  const cutaway = useMoonStore((state) => state.cutaway)
  const quakeKey = useMoonStore((state) => state.quakeKey)
  const lab = useMoonStore((state) => state.lab)
  const rangeDistance = useMoonStore((state) => state.rangeDistance)
  const formationStage = useMoonStore((state) => state.formationStage)
  const stats = useMoonStore((state) => state.stats)
  const reducedMotion = useMoonStore((state) => state.accessible)
  const controls = useRef<OrbitControlsImpl>(null)
  const dpr = quality === 'performance' ? 1 : quality === 'ultra' ? Math.min(window.devicePixelRatio || 1, 2) : Math.min(window.devicePixelRatio || 1, 1.5)
  const solarPosition = new THREE.Vector3(4.5, 2.2, 3.5)

  useEffect(() => {
    const canvas = document.querySelector('canvas')
    if (!canvas) return
    const lost = (event: Event) => { event.preventDefault(); onContextStatus(true) }
    const restored = () => onContextStatus(false)
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restored)
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
    }
  }, [onContextStatus])

  return <Canvas
    shadows
    dpr={dpr}
    camera={{ position: [3.45, 1.28, 4.1], fov: 40, near: 0.1, far: 120 }}
    gl={{ antialias: quality !== 'performance', alpha: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping }}
    onCreated={({ gl }) => { gl.setClearColor('#050912'); gl.localClippingEnabled = true }}
  >
    <color attach="background" args={['#050912']} />
    <fog attach="fog" args={['#050912', 17, 44]} />
    <ambientLight intensity={0.25} color="#9aabc6" />
    <directionalLight position={solarPosition} intensity={3.25} color="#fff4dd" castShadow shadow-mapSize={[1024, 1024]} />
    <Starfield />
    <group>
      {mode === 'interior'
        ? <Interior cutaway={cutaway} layer={interiorLayer} quakeKey={quakeKey} />
        : <TextureMoon ready={onAssetStatus} />}
      {mode === 'atlas' && <SurfaceFeatures features={features} />}
      {(mode === 'orbit' || mode === 'missions') && <OrbitalArchitecture distance={mode === 'missions' ? 3.0 : 3.35} />}
      {mode === 'orbit' && <><EclipseCones /><TidalVectors /></>}
      {mode === 'missions' && <MissionRing missions={missions} />}
      {mode === 'missions' && missions.slice(0, 18).map((mission, index) => {
        const angle = index * Math.PI * 2 / 18
        const point = orbitPoint(angle, 2.55 + (index % 2) * 0.17, 0.08 + index % 4 * 0.025)
        return <group key={mission.name} position={point} rotation-y={angle}>
          <OrbitalProbe scale={0.13} />
        </group>
      })}
      {mode === 'missions' && <MissionSurfaceMarker />}
      {mode === 'orbit' && <>
        <group position={[4.5, 2.15, 3.4]}><SunModel scale={0.8} animate={!reducedMotion} /></group>
      </>}
      {mode === 'physics' && lab === 'ranging' && <>
        <group position={[-3.02 - ((rangeDistance - 356500) / 50200) * 0.8, 0, 0]}><EarthModel radius={0.52} /></group>
        <LaserPackets distance={rangeDistance} />
        <mesh position={[-1.43, 0, 0.08]}>
          <octahedronGeometry args={[0.085, 1]} />
          <meshStandardMaterial color="#bed9c9" metalness={0.8} roughness={0.22} emissive="#32dbaa" emissiveIntensity={0.52} />
        </mesh>
      </>}
      {mode === 'physics' && lab === 'gravity' && <>
        <group position={[-2.8, -0.38, 0]}><EarthModel radius={0.68} /></group>
        <group position={[2.3, -0.18, 0]}><AstronautJumpScale scale={0.66} /></group>
        <mesh position={[2.85, -0.39, 0]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.85, 32]} />
          <meshStandardMaterial color="#467b8d" transparent opacity={0.12} side={THREE.DoubleSide} />
        </mesh>
      </>}
      {mode === 'physics' && lab === 'formation' && <>
        <group position={[-1.95, 0, 0]}><EarthModel radius={0.78} /></group>
        <group position={[1.8, 0, 0]} scale={0.56}><EarthModel radius={0.78} /></group>
        <DebrisBelt stage={formationStage} />
        <mesh position={[0, 0, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[1.2 + formationStage * 0.03, 0.018, 8, 96]} />
          <meshBasicMaterial color={formationStage < 2 ? '#ee9667' : '#85c7db'} transparent opacity={0.38} />
        </mesh>
      </>}
      {mode === 'physics' && lab !== 'ranging' && lab !== 'gravity' && <group position={[0, 1.45, 0]}><SunModel scale={0.42} animate={!reducedMotion} /></group>}
    </group>
    {stats && <StatsGl className="scene-stats" />}
    <Autopilot controls={controls} />
    {quality === 'ultra' && !reducedMotion && <EffectComposer multisampling={0}>
      <Bloom luminanceThreshold={1.25} luminanceSmoothing={0.18} intensity={0.38} mipmapBlur />
    </EffectComposer>}
  </Canvas>
}

function MissionSurfaceMarker() {
  const mission = useMoonStore((state) => state.selectedMission)
  if (!mission || mission.longitude === null || mission.latitude === null) return null
  const location = geoPoint(mission.longitude, mission.latitude, MOON_RADIUS * 1.04)
  location.applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2)
  const up = location.clone().normalize()
  const orientation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up)
  const marker = mission.type === 'crewed' ? <ApolloLM scale={0.19} /> : mission.type === 'rover' || mission.type === 'lander' ? <LunarRover scale={0.25} /> : <OrbitalProbe scale={0.23} />
  return <group position={location} quaternion={orientation}>{marker}</group>
}

export function LunarScene(props: {
  features: Feature[]
  missions: Mission[]
  onAssetStatus: (label: string) => void
  onContextStatus: (lost: boolean) => void
}) {
  return <SceneErrorBoundary fallback={<div className="scene-fallback"><strong>3D view paused</strong><span>Surface records and observatory controls remain available in readable mode.</span></div>}>
    <Suspense fallback={null}><World {...props} /></Suspense>
  </SceneErrorBoundary>
}
