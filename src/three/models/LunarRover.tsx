import * as THREE from 'three'

export function LunarRover({ scale = 1 }: { scale?: number }) {
  return <group scale={scale} position-y={0.38}>
    <mesh castShadow position-y={0.52}>
      <boxGeometry args={[1.05, 0.24, 0.68]} />
      <meshStandardMaterial color="#b9b6a7" metalness={0.62} roughness={0.43} />
    </mesh>
    <mesh position-y={0.7}>
      <boxGeometry args={[0.72, 0.09, 0.54]} />
      <meshStandardMaterial color="#d0b46f" metalness={0.65} roughness={0.4} />
    </mesh>
    {[-1, 1].map((side) => <group key={side} position={[side * 0.18, 0.78, 0]}>
      <mesh rotation-z={side * 0.08}>
        <boxGeometry args={[1.05, 0.035, 0.34]} />
        <meshStandardMaterial color="#173452" metalness={0.5} roughness={0.35} />
      </mesh>
      {Array.from({ length: 6 }, (_, index) => <mesh key={index} position={[(index - 2.5) * 0.17, 0.025, 0]}>
        <boxGeometry args={[0.009, 0.02, 0.34]} />
        <meshStandardMaterial color="#aebdca" metalness={0.72} roughness={0.3} />
      </mesh>)}
      <mesh position-y={0.025}>
        <boxGeometry args={[0.02, 0.02, 0.35]} />
        <meshStandardMaterial color="#e6d39a" metalness={0.7} roughness={0.3} />
      </mesh>
    </group>)}
    {[-1, 0, 1].flatMap((side) => [-1, 1].map((front) => {
      const position: [number, number, number] = [side * 0.44, 0.28, front * 0.38]
      return <group key={`${side}-${front}`} position={position}>
        <mesh rotation-z={side * 0.12} position={[side * 0.1, 0.1, 0]}>
          <cylinderGeometry args={[0.023, 0.023, 0.28, 8]} />
          <meshStandardMaterial color="#c0bba9" metalness={0.75} roughness={0.35} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.18, 0.18, 0.12, 24]} />
          <meshStandardMaterial color="#333c40" metalness={0.24} roughness={0.77} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} position={[0, 0, front * 0.065]}>
          <torusGeometry args={[0.15, 0.027, 8, 24]} />
          <meshStandardMaterial color="#969b94" metalness={0.8} roughness={0.42} />
        </mesh>
        {Array.from({ length: 12 }, (_, i) => <mesh key={i} rotation-x={Math.PI / 2} rotation-y={i * Math.PI / 6} position={[0, 0, front * 0.065]}>
          <boxGeometry args={[0.028, 0.06, 0.08]} />
          <meshStandardMaterial color="#a8a99d" metalness={0.6} roughness={0.57} />
        </mesh>)}
      </group>
    }))}
    <mesh position={[0, 1.05, -0.03]} castShadow>
      <cylinderGeometry args={[0.025, 0.035, 0.72, 10]} />
      <meshStandardMaterial color="#858b8a" metalness={0.78} roughness={0.33} />
    </mesh>
    <group position={[0, 1.46, -0.03]}>
      <mesh position={[-0.1, 0, 0]}>
        <sphereGeometry args={[0.105, 18, 14]} />
        <meshPhysicalMaterial color="#152633" metalness={0.56} roughness={0.14} clearcoat={1} />
      </mesh>
      <mesh position={[0.1, 0, 0]}>
        <sphereGeometry args={[0.105, 18, 14]} />
        <meshPhysicalMaterial color="#152633" metalness={0.56} roughness={0.14} clearcoat={1} />
      </mesh>
      <mesh position={[0.24, 0.12, 0]}>
        <sphereGeometry args={[0.035, 12, 10]} />
        <meshStandardMaterial color="#f2bc57" emissive="#ffac33" emissiveIntensity={1.4} />
      </mesh>
    </group>
    <group position={[0.62, 0.9, 0.02]} rotation-z={-0.48}>
      <mesh>
        <cylinderGeometry args={[0.02, 0.02, 0.62, 8]} />
        <meshStandardMaterial color="#9b988e" metalness={0.8} roughness={0.34} />
      </mesh>
      <mesh position-y={0.34}>
        <circleGeometry args={[0.2, 28]} />
        <meshStandardMaterial color="#a9aca5" side={THREE.DoubleSide} metalness={0.4} roughness={0.45} />
      </mesh>
    </group>
    <pointLight position={[0.24, 1.58, 0]} color="#67dcff" intensity={0.18} distance={2} />
  </group>
}
