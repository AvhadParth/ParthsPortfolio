'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { useMotion } from '@/lib/motion'

/** Studio reflections for the chrome, generated once on the GPU (no HDR download). */
function Environment() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const env = pmrem.fromScene(room, 0.03).texture
    scene.environment = env
    return () => {
      env.dispose()
      pmrem.dispose()
      room.dispose?.()
    }
  }, [gl, scene])
  return null
}

function Knot({ still }: { still: boolean }) {
  const mesh = useRef<THREE.Mesh>(null)
  const target = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const move = (e: PointerEvent) => {
      target.current.x = (e.clientY / window.innerHeight - 0.5) * 0.9
      target.current.y = (e.clientX / window.innerWidth - 0.5) * 1.2
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])

  useFrame((_, dt) => {
    const m = mesh.current
    if (!m) return
    const spin = still ? 0 : dt * 0.18
    m.rotation.z += spin
    m.rotation.x += (target.current.x + 0.35 - m.rotation.x) * 0.05
    m.rotation.y += (target.current.y - m.rotation.y) * 0.05
  })

  return (
    <mesh ref={mesh} rotation={[0.35, 0, 0]}>
      <torusKnotGeometry args={[1, 0.34, 260, 40, 2, 3]} />
      <meshStandardMaterial color="#d4ff2a" metalness={1} roughness={0.13} envMapIntensity={1.25} />
    </mesh>
  )
}

export default function ChromeObject({ className = '' }: { className?: string }) {
  const wrap = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(true)
  const { still } = useMotion()

  useEffect(() => {
    if (!wrap.current) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting))
    io.observe(wrap.current)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={wrap} className={className} aria-hidden>
      <Canvas
        dpr={[1, 1.6]}
        camera={{ position: [0, 0, 5.2], fov: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        frameloop={inView ? 'always' : 'never'}
      >
        <Environment />
        <directionalLight position={[3, 4, 5]} intensity={2.2} color="#ffffff" />
        <directionalLight position={[-4, -2, -3]} intensity={1.4} color="#d4ff2a" />
        <Knot still={still} />
      </Canvas>
    </div>
  )
}
