export function OrbitalProbe({ scale = 1 }: { scale?: number }) {
  return <group scale={scale}>
    <mesh castShadow>
      <cylinderGeometry args={[0.23, 0.23, 0.66, 20]} />
      <meshStandardMaterial color="#a9a69a" metalness={0.72} roughness={0.37} />
    </mesh>
    {[-0.25, 0, 0.25].map((y) => <mesh key={y} position-y={y}>
      <torusGeometry args={[0.235, 0.035, 8, 24]} />
      <meshStandardMaterial color="#c8a562" metalness={0.62} roughness={0.42} />
    </mesh>)}
    <mesh position-y={0.39}>
      <cylinderGeometry args={[0.19, 0.11, 0.15, 18]} />
      <meshStandardMaterial color="#b7b4a9" metalness={0.73} roughness={0.34} />
    </mesh>
    {[-1, 1].map((side) => <group key={side} position={[side * 0.88, 0, 0]}>
      <mesh>
        <boxGeometry args={[1.08, 0.04, 0.72]} />
        <meshStandardMaterial color="#133253" metalness={0.45} roughness={0.28} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[(i - 3.5) * 0.135, 0.026, 0]}>
        <boxGeometry args={[0.009, 0.018, 0.72]} />
        <meshStandardMaterial color="#c4cbd0" metalness={0.78} roughness={0.25} />
      </mesh>)}
      {[-1, 1].map((edge) => <mesh key={edge} position={[0, 0.025, edge * 0.35]}>
        <boxGeometry args={[1.08, 0.018, 0.012]} />
        <meshStandardMaterial color="#d1d2c8" metalness={0.72} roughness={0.33} />
      </mesh>)}
    </group>)}
    <group position={[0.05, 0.3, 0.24]} rotation-x={Math.PI / 2}>
      <mesh>
        <circleGeometry args={[0.26, 28]} />
        <meshStandardMaterial color="#d2c9b3" side={2} metalness={0.45} roughness={0.38} />
      </mesh>
      <mesh position-z={0.05}>
        <circleGeometry args={[0.19, 28]} />
        <meshStandardMaterial color="#1b344c" side={2} metalness={0.35} roughness={0.26} />
      </mesh>
    </group>
    <mesh position={[0, 0, -0.46]} rotation-z={Math.PI / 2}>
      <cylinderGeometry args={[0.015, 0.015, 0.86, 8]} />
      <meshStandardMaterial color="#b4b8b4" metalness={0.8} roughness={0.3} />
    </mesh>
    <mesh position-y={-0.4}>
      <cylinderGeometry args={[0.07, 0.12, 0.17, 16]} />
      <meshStandardMaterial color="#665547" emissive="#ff7f2a" emissiveIntensity={0.32} metalness={0.4} roughness={0.5} />
    </mesh>
  </group>
}
