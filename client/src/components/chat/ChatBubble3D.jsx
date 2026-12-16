import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";

function FloatingChatSphere() {
  const meshRef = useRef(null);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.y += delta * 0.55;
    meshRef.current.rotation.x += delta * 0.2;
  });

  return (
    <Float speed={1.6} rotationIntensity={0.25} floatIntensity={0.35}>
      <group ref={meshRef}>
        <mesh>
          <sphereGeometry args={[0.58, 24, 24]} />
          <meshStandardMaterial
            color="#bb3a1d"
            emissive="#7a2512"
            emissiveIntensity={0.28}
            roughness={0.35}
            metalness={0.2}
          />
        </mesh>
        <mesh rotation={[Math.PI / 3, 0.3, 0]}>
          <torusGeometry args={[0.82, 0.04, 12, 40]} />
          <meshStandardMaterial
            color="#5a9aa8"
            roughness={0.4}
            metalness={0.3}
          />
        </mesh>
      </group>
    </Float>
  );
}

export default function ChatBubble3D() {
  return (
    <div className="h-12 w-12" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 2.6], fov: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      >
        <ambientLight intensity={0.75} />
        <directionalLight position={[2, 3, 2]} intensity={1} />
        <FloatingChatSphere />
      </Canvas>
    </div>
  );
}
