import { useMemo } from 'react'
import * as THREE from 'three'

function Strut({ from, to, radius = 0.027, color = '#d8b46c' }: { from: [number, number, number]; to: [number, number, number]; radius?: number; color?: string }) {
  const { center, length, quaternion } = useMemo(() => {
    const start = new THREE.Vector3(...from)
    const end = new THREE.Vector3(...to)
    const axis = new THREE.Vector3(0, 1, 0)
    const direction = end.clone().sub(start)
    return {
      center: start.clone().add(end).multiplyScalar(0.5),
      length: direction.length(),
      quaternion: new THREE.Quaternion().setFromUnitVectors(axis, direction.normalize()),
    }
  }, [from, to])
  return <mesh position={center} quaternion={quaternion} castShadow>
    <cylinderGeometry args={[radius, radius, length, 8]} />
    <meshStandardMaterial color={color} metalness={0.78} roughness={0.35} />
  </mesh>
}

export function ApolloLM({ scale = 1 }: { scale?: number }) {
  return <group scale={scale} position-y={0.58}>
    <mesh castShadow receiveShadow position-y={0.18}>
      <cylinderGeometry args={[0.78, 0.88, 0.46, 8]} />
      <meshStandardMaterial color="#b58a46" metalness={0.66} roughness={0.44} />
    </mesh>
    {Array.from({ length: 8 }, (_, index) => <mesh key={index} position={[Math.sin(index * Math.PI / 4) * 0.73, 0.18, Math.cos(index * Math.PI / 4) * 0.73]} rotation-y={index * Math.PI / 4}>
      <boxGeometry args={[0.2, 0.43, 0.09]} />
      <meshStandardMaterial color={index % 2 ? '#c39a55' : '#84704e'} metalness={0.4} roughness={0.53} />
    </mesh>)}
    <mesh castShadow position={[0, 0.57, 0]}>
      <cylinderGeometry args={[0.37, 0.52, 0.35, 6]} />
      <meshStandardMaterial color="#c7aa72" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh castShadow position={[0, 0.92, 0]}>
      <cylinderGeometry args={[0.3, 0.39, 0.34, 6]} />
      <meshStandardMaterial color="#9b9b8b" metalness={0.72} roughness={0.3} />
    </mesh>
    <mesh position={[0, 0.96, 0.29]} rotation-x={-0.18}>
      <boxGeometry args={[0.34, 0.18, 0.035]} />
      <meshPhysicalMaterial color="#071420" metalness={0.48} roughness={0.1} clearcoat={1} />
    </mesh>
    <mesh position={[-0.2, 0.97, 0.2]} rotation-y={-0.68}>
      <boxGeometry args={[0.1, 0.17, 0.035]} />
      <meshPhysicalMaterial color="#071420" metalness={0.48} roughness={0.1} />
    </mesh>
    <mesh position={[0.2, 0.97, 0.2]} rotation-y={0.68}>
      <boxGeometry args={[0.1, 0.17, 0.035]} />
      <meshPhysicalMaterial color="#071420" metalness={0.48} roughness={0.1} />
    </mesh>
    {Array.from({ length: 4 }, (_, index) => {
      const angle = Math.PI / 4 + index * Math.PI / 2
      const x = Math.sin(angle)
      const z = Math.cos(angle)
      return <group key={index}>
        <Strut from={[x * 0.4, 0.02, z * 0.4]} to={[x * 0.97, -0.22, z * 0.97]} radius={0.04} />
        <Strut from={[x * 0.97, -0.22, z * 0.97]} to={[x * 1.17, -0.78, z * 1.17]} radius={0.022} color="#e2c47e" />
        <mesh position={[x * 1.17, -0.79, z * 1.17]} rotation-x={-Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.05, 24]} />
          <meshStandardMaterial color="#c5b790" metalness={0.72} roughness={0.42} />
        </mesh>
        <mesh position={[x * 1.17, -0.86, z * 1.17]}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshStandardMaterial color="#f4d276" emissive="#a66b12" emissiveIntensity={0.2} />
        </mesh>
      </group>
    })}
    <Strut from={[-0.27, -0.15, 0.2]} to={[-0.35, -0.69, 0.35]} radius={0.018} color="#d5c59d" />
    {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[-0.34, -0.25 - i * 0.09, 0.33]} rotation-z={Math.PI / 2}>
      <cylinderGeometry args={[0.014, 0.014, 0.25, 6]} />
      <meshStandardMaterial color="#c7b38a" metalness={0.6} roughness={0.5} />
    </mesh>)}
    <mesh position={[0.46, 0.79, 0]} rotation-z={-0.58}>
      <cylinderGeometry args={[0.018, 0.018, 0.56, 8]} />
      <meshStandardMaterial color="#aeb6b8" metalness={0.8} roughness={0.3} />
    </mesh>
    <mesh position={[0.64, 1.08, 0]} rotation-x={Math.PI / 2}>
      <circleGeometry args={[0.18, 24]} />
      <meshStandardMaterial color="#d8d1bc" side={THREE.DoubleSide} metalness={0.45} roughness={0.38} />
    </mesh>
    <mesh position={[-0.48, 0.8, -0.14]}>
      <boxGeometry args={[0.16, 0.28, 0.12]} />
      <meshStandardMaterial color="#786848" metalness={0.42} roughness={0.58} />
    </mesh>
  </group>
}
