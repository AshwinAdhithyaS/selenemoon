import * as THREE from 'three'

type LunarMaps = {
  color: THREE.CanvasTexture
  height: THREE.CanvasTexture
  normal: THREE.CanvasTexture
  roughness: THREE.CanvasTexture
}

type Basin = { lon: number; lat: number; radius: number; shade: number }

const maria: Basin[] = [
  { lon: 23, lat: 9, radius: 0.14, shade: 0.48 },
  { lon: -16, lat: 33, radius: 0.2, shade: 0.46 },
  { lon: -58, lat: 18, radius: 0.28, shade: 0.47 },
  { lon: 18, lat: 28, radius: 0.12, shade: 0.47 },
  { lon: 59, lat: 17, radius: 0.1, shade: 0.47 },
  { lon: 54, lat: -8, radius: 0.14, shade: 0.47 },
  { lon: -17, lat: -22, radius: 0.12, shade: 0.47 },
  { lon: -39, lat: -24, radius: 0.08, shade: 0.47 },
]

const craters = [
  { lon: -11.4, lat: -43.3, radius: 0.024, ray: 0.12 },
  { lon: -20.1, lat: 9.6, radius: 0.027, ray: 0.14 },
  { lon: -47.4, lat: 23.7, radius: 0.012, ray: 0.06 },
  { lon: -38, lat: 8.1, radius: 0.009, ray: 0.05 },
  { lon: -95, lat: -19, radius: 0.24, ray: 0 },
]

function smoothstep(a: number, b: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function wrappedLongitude(a: number, b: number) {
  const delta = Math.abs(a - b) % 360
  return Math.min(delta, 360 - delta)
}

function noise(x: number, y: number, seed: number) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453
  return n - Math.floor(n)
}

function fbm(x: number, y: number, seed: number) {
  let total = 0
  let amplitude = 0.52
  let frequency = 1
  for (let octave = 0; octave < 5; octave += 1) {
    const gx = x * frequency
    const gy = y * frequency
    const ix = Math.floor(gx)
    const iy = Math.floor(gy)
    const fx = gx - ix
    const fy = gy - iy
    const ux = fx * fx * (3 - 2 * fx)
    const uy = fy * fy * (3 - 2 * fy)
    const a = noise(ix, iy, seed + octave)
    const b = noise(ix + 1, iy, seed + octave)
    const c = noise(ix, iy + 1, seed + octave)
    const d = noise(ix + 1, iy + 1, seed + octave)
    total += (a + (b - a) * ux + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy) * amplitude
    amplitude *= 0.5
    frequency *= 2.03
  }
  return total
}

function makeTexture(canvas: HTMLCanvasElement, isColor = false) {
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.ClampToEdgeWrapping
  texture.anisotropy = 8
  return texture
}

export function createProceduralLunarMaps(width = 2048, height = 1024): LunarMaps {
  const canvases = Array.from({ length: 4 }, () => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    return canvas
  })
  const contexts = canvases.map((canvas) => canvas.getContext('2d'))
  if (contexts.some((context) => context === null)) throw new Error('Canvas 2D context is unavailable for procedural lunar maps')
  const [colorContext, heightContext, normalContext, roughnessContext] = contexts as CanvasRenderingContext2D[]
  const colorData = colorContext.createImageData(width, height)
  const heightData = heightContext.createImageData(width, height)
  const normalData = normalContext.createImageData(width, height)
  const roughnessData = roughnessContext.createImageData(width, height)
  const elevations = new Uint8Array(width * height)
  for (let y = 0; y < height; y += 1) {
    const latitude = 90 - (y / height) * 180
    const normalizedLatitude = y / height
    const latitudeNoise = Math.max(0.08, Math.cos((latitude * Math.PI) / 180))
    for (let x = 0; x < width; x += 1) {
      const longitude = (x / width) * 360 - 180
      const angle = (x / width) * Math.PI * 2
      const n = fbm(Math.cos(angle) * 3, Math.sin(angle) * 3 + normalizedLatitude * 2.8, 23) * latitudeNoise
      const fine = fbm(Math.cos(angle) * 26, Math.sin(angle) * 26 + normalizedLatitude * 13, 41) * latitudeNoise
      let basin = 0
      for (const sea of maria) {
        const dx = wrappedLongitude(longitude, sea.lon) * Math.cos((latitude + sea.lat) * Math.PI / 360)
        const distance = Math.hypot(dx, latitude - sea.lat)
        basin = Math.max(basin, (1 - smoothstep(sea.radius * 0.72, sea.radius, distance)) * sea.shade)
      }

      let relief = n * 0.26 + fine * 0.09
      for (const crater of craters) {
        const dx = wrappedLongitude(longitude, crater.lon) * Math.cos(latitude * Math.PI / 180)
        const distance = Math.hypot(dx, latitude - crater.lat) / crater.radius
        if (distance < 1.5) {
          const bowl = 1 - smoothstep(0.5, 0.98, distance)
          const rim = Math.exp(-(((distance - 1.02) / 0.09) ** 2))
          relief += (rim * 0.7 - bowl * 0.55) * 0.16
        }
        if (crater.ray > 0) {
          const angle = Math.atan2(latitude - crater.lat, dx)
          const spokes = Math.pow(Math.max(0, Math.cos(angle * 17 + distance * 10)), 28)
          relief += spokes * Math.max(0, 1 - distance / 9) * crater.ray * 0.25
        }
      }
      const heightValue = Math.max(0, Math.min(255, 122 + (relief - basin * 0.24) * 250))
      const basaltMix = Math.min(1, basin * 1.7)
      const pixel = y * width + x
      const index = pixel * 4
      const bright = 0.55 + n * 0.38 + fine * 0.1
      colorData.data[index] = bright * (195 - basaltMix * 83)
      colorData.data[index + 1] = bright * (190 - basaltMix * 82)
      colorData.data[index + 2] = bright * (183 - basaltMix * 75)
      colorData.data[index + 3] = 255
      heightData.data[index] = heightValue
      heightData.data[index + 1] = heightValue
      heightData.data[index + 2] = heightValue
      heightData.data[index + 3] = 255
      const roughness = Math.round(220 - basaltMix * 56 + fine * 22)
      roughnessData.data[index] = roughnessData.data[index + 1] = roughnessData.data[index + 2] = roughness
      roughnessData.data[index + 3] = 255
      elevations[pixel] = heightValue
    }
  }
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const pixel = y * width + x
      const left = elevations[y * width + (x + width - 1) % width]
      const right = elevations[y * width + (x + 1) % width]
      const up = elevations[Math.max(0, y - 1) * width + x]
      const down = elevations[Math.min(height - 1, y + 1) * width + x]
      const index = pixel * 4
      normalData.data[index] = Math.max(0, Math.min(255, 128 - (right - left) * 2))
      normalData.data[index + 1] = Math.max(0, Math.min(255, 128 - (down - up) * 2))
      normalData.data[index + 2] = 250
      normalData.data[index + 3] = 255
    }
  }
  colorContext.putImageData(colorData, 0, 0)
  heightContext.putImageData(heightData, 0, 0)
  normalContext.putImageData(normalData, 0, 0)
  roughnessContext.putImageData(roughnessData, 0, 0)
  return {
    color: makeTexture(canvases[0], true),
    height: makeTexture(canvases[1]),
    normal: makeTexture(canvases[2]),
    roughness: makeTexture(canvases[3]),
  }
}
