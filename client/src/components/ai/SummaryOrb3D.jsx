import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";

function ParticleOrb() {
  const groupRef = useRef(null);

  const ringPoints = useMemo(() => {
    const count = 48;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 0.78;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    return positions;
  }, []);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.45;
    groupRef.current.rotation.x += delta * 0.18;
  });

  return (
    <Float speed={1.5} rotationIntensity={0.25} floatIntensity={0.35}>
      <group ref={groupRef}>
        <mesh>
          <icosahedronGeometry args={[0.42, 2]} />
          <meshStandardMaterial
            color="#c85a3a"
            emissive="#a34328"
            emissiveIntensity={0.35}
            roughness={0.45}
            metalness={0.15}
            wireframe
          />
        </mesh>
        <points>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={ringPoints.length / 3}
              array={ringPoints}
              itemSize={3}
            />
          </bufferGeometry>
          <pointsMaterial
            color="#d98a5f"
            size={0.055}
            sizeAttenuation
            transparent
            opacity={0.85}
          />
        </points>
        <Sparkles
          count={24}
          scale={2.1}
          size={2.2}
          speed={0.35}
          opacity={0.65}
          color="#5a9aa8"
        />
      </group>
    </Float>
  );
}

export default function SummaryOrb3D() {
  return (
    <div
      className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl"
      aria-hidden="true"
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 2.5], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      >
        <ambientLight intensity={0.7} />
        <directionalLight position={[2, 2, 3]} intensity={0.9} />
        <ParticleOrb />
      </Canvas>
    </div>
  );
}
