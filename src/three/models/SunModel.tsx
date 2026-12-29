import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export function SunModel({ scale = 1, animate = true }: { scale?: number; animate?: boolean }) {
  const plasma = useRef<THREE.Mesh>(null)
  useFrame((_, delta) => {
    if (animate && plasma.current) plasma.current.rotation.y += delta * 0.035
  })
  return <group scale={scale}>
    <mesh ref={plasma}>
      <sphereGeometry args={[0.48, 48, 36]} />
      <meshBasicMaterial color="#ffd18a" />
    </mesh>
    <mesh>
      <sphereGeometry args={[0.53, 32, 24]} />
      <meshBasicMaterial color="#ff9d51" transparent opacity={0.08} side={THREE.BackSide} />
    </mesh>
    <mesh rotation-y={0.32}>
      <torusGeometry args={[0.62, 0.035, 8, 80]} />
      <meshBasicMaterial color="#ffbd6d" transparent opacity={0.22} />
    </mesh>
    <pointLight color="#ffe0a6" intensity={2.2} distance={20} decay={2} />
  </group>
}
