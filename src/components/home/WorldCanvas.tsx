import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useAudioRuntime } from '../audio/audioRuntime'

const starPositions = new Float32Array(
  Array.from({ length: 270 }, (_, index) => {
    const point = Math.floor(index / 3)
    const axis = index % 3
    const angle = point * 2.399963
    const radius = 1.2 + ((point * 37) % 100) / 38
    if (axis === 0) return Math.cos(angle) * radius
    if (axis === 1) return Math.sin(angle * 1.31) * radius * 0.65
    return -1.2 + ((point * 53) % 100) / 34
  }),
)

function SignalAstrolabe() {
  const groupRef = useRef<THREE.Group>(null)
  const coreRef = useRef<THREE.Mesh>(null)
  const outerRef = useRef<THREE.Mesh>(null)
  const { levelRef } = useAudioRuntime()

  useFrame((state, delta) => {
    const group = groupRef.current
    const core = coreRef.current
    const outer = outerRef.current
    if (!group || !core || !outer) return

    const level = levelRef.current
    group.rotation.y += delta * (0.11 + level * 0.22)
    group.rotation.x += (state.pointer.y * 0.18 - group.rotation.x) * 0.035
    group.rotation.z += (-state.pointer.x * 0.12 - group.rotation.z) * 0.035
    core.scale.setScalar(1 + level * 0.24)
    outer.rotation.z -= delta * (0.18 + level * 0.38)
  })

  return (
    <group ref={groupRef} rotation={[0.38, -0.35, -0.08]}>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#e6fbff" size={0.022} transparent opacity={0.74} sizeAttenuation blending={THREE.AdditiveBlending} />
      </points>

      <mesh ref={outerRef}>
        <torusGeometry args={[1.77, 0.012, 8, 180]} />
        <meshBasicMaterial color="#e6c77c" transparent opacity={0.76} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh rotation={[Math.PI / 2.8, 0.16, 0.45]}>
        <torusGeometry args={[1.37, 0.008, 8, 160]} />
        <meshBasicMaterial color="#65d8f3" transparent opacity={0.58} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh rotation={[0.32, Math.PI / 2.4, -0.28]}>
        <torusGeometry args={[1.05, 0.008, 8, 140]} />
        <meshBasicMaterial color="#ff907f" transparent opacity={0.48} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh ref={coreRef}>
        <icosahedronGeometry args={[0.34, 1]} />
        <meshStandardMaterial color="#fff4ce" emissive="#d99b4a" emissiveIntensity={1.35} roughness={0.18} metalness={0.72} wireframe />
      </mesh>
      <pointLight color="#72e3ff" intensity={10} distance={5} position={[0.9, 0.2, 1.4]} />
      <pointLight color="#ff8c78" intensity={7} distance={4} position={[-1.2, -0.6, 0.8]} />
    </group>
  )
}

export default function WorldCanvas() {
  return (
    <Canvas
      className="world-canvas"
      camera={{ position: [0, 0, 5.4], fov: 42 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
    >
      <ambientLight intensity={0.34} />
      <SignalAstrolabe />
    </Canvas>
  )
}
