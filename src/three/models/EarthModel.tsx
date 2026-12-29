import { useMemo } from 'react'
import * as THREE from 'three'

function makeEarthMaps() {
  const width = 512
  const height = 256
  const colorCanvas = document.createElement('canvas')
  const cloudCanvas = document.createElement('canvas')
  colorCanvas.width = cloudCanvas.width = width
  colorCanvas.height = cloudCanvas.height = height
  const colorContext = colorCanvas.getContext('2d')
  const cloudContext = cloudCanvas.getContext('2d')
  if (!colorContext || !cloudContext) throw new Error('Canvas 2D context is unavailable for procedural Earth maps')
  const color = colorContext.createImageData(width, height)
  const clouds = cloudContext.createImageData(width, height)
  for (let y = 0; y < height; y += 1) {
    const lat = (0.5 - y / height) * Math.PI
    for (let x = 0; x < width; x += 1) {
      const lon = (x / width - 0.5) * Math.PI * 2
      const index = (y * width + x) * 4
      const landSignal =
        Math.sin(lon * 2.3 + Math.sin(lat * 5.2)) * 0.46 +
        Math.cos(lat * 4.1 + Math.cos(lon * 3.2)) * 0.32 +
        Math.sin((lon + lat) * 7.3) * 0.18 +
        Math.cos((lon - lat * 2) * 10.1) * 0.1
      const polar = Math.abs(lat) > 1.33
      const isLand = landSignal > 0.19
      color.data[index] = polar ? 157 : isLand ? 64 + Math.max(0, landSignal) * 34 : 24
      color.data[index + 1] = polar ? 174 : isLand ? 88 + Math.max(0, landSignal) * 44 : 79
      color.data[index + 2] = polar ? 188 : isLand ? 57 + Math.max(0, landSignal) * 24 : 132
      color.data[index + 3] = 255

      const cloudSignal = Math.sin(lon * 11 + lat * 7) + Math.cos(lon * 17 - lat * 12) + Math.sin(lon * 27 + lat * 18)
      const cloudAlpha = cloudSignal > 1.1 ? Math.min(150, (cloudSignal - 1.1) * 95) : 0
      clouds.data[index] = 230
      clouds.data[index + 1] = 239
      clouds.data[index + 2] = 247
      clouds.data[index + 3] = cloudAlpha
    }
  }
  colorContext.putImageData(color, 0, 0)
  cloudContext.putImageData(clouds, 0, 0)
  const map = new THREE.CanvasTexture(colorCanvas)
  map.colorSpace = THREE.SRGBColorSpace
  const cloudMap = new THREE.CanvasTexture(cloudCanvas)
  cloudMap.colorSpace = THREE.SRGBColorSpace
  return { map, cloudMap }
}

export function EarthModel({ radius = 0.45 }: { radius?: number }) {
  const textures = useMemo(makeEarthMaps, [])
  return <group>
    <mesh>
      <sphereGeometry args={[radius, 64, 48]} />
      <meshStandardMaterial map={textures.map} roughness={0.78} metalness={0.05} />
    </mesh>
    <mesh scale={1.012}>
      <sphereGeometry args={[radius, 48, 36]} />
      <meshStandardMaterial map={textures.cloudMap} transparent opacity={0.42} depthWrite={false} roughness={1} />
    </mesh>
    <mesh scale={1.04}>
      <sphereGeometry args={[radius, 48, 36]} />
      <meshBasicMaterial color="#53a9ff" transparent opacity={0.08} side={THREE.BackSide} />
    </mesh>
  </group>
}
