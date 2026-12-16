import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Html, Line, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import {
  ARCHITECTURE_EDGES,
  ARCHITECTURE_NODES,
} from "./architectureNodes";

function NodeMesh({ node, selected, onSelect }) {
  return (
    <Float speed={1.2} rotationIntensity={0.1} floatIntensity={0.2}>
      <group position={node.position}>
        <mesh
          onClick={(e) => {
            e.stopPropagation();
            onSelect(node.id);
          }}
        >
          <dodecahedronGeometry args={[selected ? 0.52 : 0.44, 1]} />
          <meshStandardMaterial
            color={node.color}
            emissive={node.color}
            emissiveIntensity={selected ? 0.45 : 0.18}
            roughness={0.35}
            metalness={0.25}
          />
        </mesh>
        <Html position={[0, -0.78, 0]} center distanceFactor={8}>
          <button
            type="button"
            onClick={() => onSelect(node.id)}
            className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow-sm ${
              selected
                ? "border-brand bg-brand text-white"
                : "border-sand bg-cream/95 text-ink"
            }`}
          >
            {node.label}
          </button>
        </Html>
      </group>
    </Float>
  );
}

function TravellingPulse({ fromPos, toPos, color, speed, offset = 0 }) {
  const pulseRef = useRef(null);
  const start = useMemo(() => new THREE.Vector3(...fromPos), [fromPos]);
  const end = useMemo(() => new THREE.Vector3(...toPos), [toPos]);

  useFrame(({ clock }) => {
    if (!pulseRef.current) return;
    const t = (clock.getElapsedTime() * speed + offset) % 1;
    pulseRef.current.position.lerpVectors(start, end, t);
  });

  return (
    <group>
      <Line points={[fromPos, toPos]} color={color} lineWidth={1.5} opacity={0.45} transparent />
      <mesh ref={pulseRef}>
        <sphereGeometry args={[0.09, 14, 14]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

export default function ArchitectureScene3D({ selectedId, onSelect }) {
  const nodeMap = useMemo(
    () => new Map(ARCHITECTURE_NODES.map((n) => [n.id, n])),
    []
  );

  return (
    <div className="h-[22rem] w-full overflow-hidden rounded-2xl border border-sand bg-cream/40 sm:h-[26rem]">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.8, 6.2], fov: 44 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      >
        <ambientLight intensity={0.75} />
        <directionalLight position={[4, 5, 4]} intensity={0.95} />

        {ARCHITECTURE_EDGES.map((edge, idx) => {
          const from = nodeMap.get(edge.from);
          const to = nodeMap.get(edge.to);
          if (!from || !to) return null;
          return (
            <TravellingPulse
              key={`${edge.from}-${edge.to}`}
              fromPos={from.position}
              toPos={to.position}
              color={edge.color}
              speed={edge.speed}
              offset={idx * 0.33}
            />
          );
        })}

        {ARCHITECTURE_NODES.map((node) => (
          <NodeMesh
            key={node.id}
            node={node}
            selected={selectedId === node.id}
            onSelect={onSelect}
          />
        ))}

        <OrbitControls
          enableZoom={false}
          enablePan={false}
          dampingFactor={0.08}
          maxPolarAngle={Math.PI / 1.8}
          minPolarAngle={Math.PI / 3}
        />
      </Canvas>
    </div>
  );
}
