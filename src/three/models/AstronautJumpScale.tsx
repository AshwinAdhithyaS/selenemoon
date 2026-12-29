import * as THREE from 'three'

export function AstronautJumpScale({ scale = 1 }: { scale?: number }) {
  return <group scale={scale} position-y={0.46}>
    <mesh position={[0.78, 0.72, 0]}>
      <cylinderGeometry args={[0.022, 0.022, 1.45, 10]} />
      <meshStandardMaterial color="#79d8f6" emissive="#1e728e" emissiveIntensity={0.35} metalness={0.55} roughness={0.3} />
    </mesh>
    {Array.from({ length: 8 }, (_, index) => <mesh key={index} position={[0.85, 0.12 + index * 0.18, 0]}>
      <boxGeometry args={[index % 2 === 0 ? 0.13 : 0.075, 0.012, 0.025]} />
      <meshStandardMaterial color="#b4eaf6" emissive="#1e728e" emissiveIntensity={0.24} />
    </mesh>)}
    <group position={[-0.12, 0.28, 0]}>
      <mesh position-y={0.64} castShadow>
        <capsuleGeometry args={[0.14, 0.4, 6, 12]} />
        <meshStandardMaterial color="#e2e4df" metalness={0.2} roughness={0.62} />
      </mesh>
      <mesh position-y={0.98}>
        <sphereGeometry args={[0.19, 20, 16]} />
        <meshStandardMaterial color="#ece9dc" metalness={0.26} roughness={0.42} />
      </mesh>
      <mesh position={[0, 0.98, 0.145]}>
        <sphereGeometry args={[0.123, 20, 14]} />
        <meshPhysicalMaterial color="#b87b2c" metalness={0.82} roughness={0.15} clearcoat={1} />
      </mesh>
      <mesh position={[-0.23, 0.62, -0.02]}>
        <boxGeometry args={[0.22, 0.35, 0.18]} />
        <meshStandardMaterial color="#c5c6bf" metalness={0.28} roughness={0.65} />
      </mesh>
      {[-1, 1].map((side) => <group key={side} position={[side * 0.26, 0.66, 0]} rotation-z={side * 0.32}>
        <mesh position-y={-0.18}>
          <capsuleGeometry args={[0.055, 0.34, 4, 8]} />
          <meshStandardMaterial color="#d9dbd5" roughness={0.58} />
        </mesh>
        <mesh position-y={-0.43}>
          <sphereGeometry args={[0.065, 12, 10]} />
          <meshStandardMaterial color="#c7c9c4" roughness={0.64} />
        </mesh>
      </group>)}
      {[-1, 1].map((side) => <group key={side} position={[side * 0.095, 0.35, 0]} rotation-z={side * 0.13}>
        <mesh position-y={-0.2}>
          <capsuleGeometry args={[0.068, 0.3, 5, 10]} />
          <meshStandardMaterial color="#d7d9d4" roughness={0.62} />
        </mesh>
        <mesh position={[side * 0.02, -0.38, 0.06]}>
          <boxGeometry args={[0.13, 0.07, 0.22]} />
          <meshStandardMaterial color="#393e3d" roughness={0.8} />
        </mesh>
      </group>)}
    </group>
    <mesh position-y={0.01} rotation-x={-Math.PI / 2}>
      <circleGeometry args={[1.3, 40]} />
      <meshStandardMaterial color="#536274" transparent opacity={0.15} side={THREE.DoubleSide} />
    </mesh>
  </group>
}
