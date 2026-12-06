import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Float, MeshDistortMaterial, OrbitControls, Sparkles } from '@react-three/drei'
import type * as THREE from 'three'
import { useReducedMotion } from '../motion'

export type Hero3DMode = 'website' | 'store' | 'app'

const MODE_PALETTE: Record<Hero3DMode, { color: string; emissive: string; ring: string }> = {
  website: { color: '#6366f1', emissive: '#312e81', ring: '#a5b4fc' },
  store: { color: '#14b8a6', emissive: '#115e59', ring: '#5eead4' },
  app: { color: '#f43f5e', emissive: '#881337', ring: '#fda4af' },
}

function ResourceDisposer() {
  const { gl, scene } = useThree()
  useEffect(() => {
    return () => {
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (mesh.geometry) mesh.geometry.dispose()
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
          mats.forEach((m) => m.dispose())
        }
      })
      gl.dispose()
    }
  }, [gl, scene])
  return null
}

function StudioSculpture({ mode, reduced }: { mode: Hero3DMode; reduced: boolean }) {
  const coreRef = useRef<THREE.Mesh>(null)
  const ringRef = useRef<THREE.Mesh>(null)
  const palette = MODE_PALETTE[mode]

  useFrame((_, delta) => {
    if (reduced) return
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.35
      coreRef.current.rotation.x += delta * 0.14
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 0.25
      ringRef.current.rotation.x = Math.PI / 3
    }
  })

  return (
    <group>
      <Float
        speed={reduced ? 0 : 2.1}
        rotationIntensity={reduced ? 0 : 0.45}
        floatIntensity={reduced ? 0 : 0.75}
      >
        <mesh ref={coreRef}>
          {mode === 'website' && <icosahedronGeometry args={[1.18, 2]} />}
          {mode === 'store' && <torusKnotGeometry args={[0.85, 0.28, 128, 24]} />}
          {mode === 'app' && <octahedronGeometry args={[1.25, 1]} />}
          <MeshDistortMaterial
            color={palette.color}
            emissive={palette.emissive}
            emissiveIntensity={0.45}
            roughness={0.18}
            metalness={0.78}
            distort={reduced ? 0 : 0.24}
            speed={reduced ? 0 : 2.2}
          />
        </mesh>

        <mesh ref={ringRef}>
          <torusGeometry args={[1.72, 0.025, 16, 96]} />
          <meshStandardMaterial
            color={palette.ring}
            emissive={palette.ring}
            emissiveIntensity={0.6}
            metalness={0.85}
            roughness={0.2}
          />
        </mesh>
      </Float>

      {!reduced && (
        <Sparkles
          count={28}
          scale={4.2}
          size={2.2}
          speed={0.45}
          opacity={0.7}
          color={palette.ring}
        />
      )}
    </group>
  )
}

export default function Hero3DScene({ mode }: { mode: Hero3DMode }) {
  const reduced = useReducedMotion()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <div className="hero-r3f-wrap" aria-label="Interactive 3D studio sculpture">
      {mounted ? (
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0, 4.6], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <ResourceDisposer />
          <ambientLight intensity={0.7} />
          <directionalLight position={[4, 5, 4]} intensity={1.8} color="#ffffff" />
          <pointLight position={[-4, -3, 2]} intensity={1.1} color={MODE_PALETTE[mode].ring} />
          <StudioSculpture mode={mode} reduced={reduced} />
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            autoRotate={!reduced}
            autoRotateSpeed={0.9}
          />
        </Canvas>
      ) : null}
      <span className="hero-r3f-hint">Drag to rotate 3D</span>
    </div>
  )
}
