"use client";

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Mesh, Color, BufferAttribute, IcosahedronGeometry } from "three";
import { Html } from "@react-three/drei";

const CONFIG = {
  position: [2, 0, 0] as [number, number, number],
  rotationSpeed: 0.006,
  topColor: "#4f46e5", // indigo
  bottomColor: "#22d3ee", // cyan
};

interface ObjectBProps {
  isSpeaking?: boolean;
  text?: string;
}

// TODO: Friend can replace this with VRM avatar
// Just keep the same props interface: { isSpeaking, text }
export function ObjectB({ isSpeaking = false, text = "" }: ObjectBProps) {
  const meshRef = useRef<Mesh>(null);

  const geometry = useMemo(() => {
    const geo = new IcosahedronGeometry(0.8, 0);

    const position = geo.attributes.position;
    const colors = [];

    const top = new Color(CONFIG.topColor);
    const bottom = new Color(CONFIG.bottomColor);

    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i);
      const t = (y + 1) / 2; // normalize approx -1 → 1

      const color = bottom.clone().lerp(top, t);
      colors.push(color.r, color.g, color.b);
    }

    geo.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
    return geo;
  }, []);

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    const t = state.clock.elapsedTime;

    // Base motion
    meshRef.current.rotation.y += CONFIG.rotationSpeed;
    meshRef.current.rotation.x += CONFIG.rotationSpeed * 0.3;

    // Speaking response
    const targetScale = isSpeaking ? 1.15 : 1;
    meshRef.current.scale.lerp(
      { x: targetScale, y: targetScale, z: targetScale } as any,
      0.1,
    );

    if (isSpeaking) {
      meshRef.current.rotation.z = Math.sin(t * 8) * 0.1;
    } else {
      meshRef.current.rotation.z *= 0.9;
    }
  });

  return (
    <group position={CONFIG.position}>
      <mesh ref={meshRef} geometry={geometry}>
        <meshStandardMaterial vertexColors roughness={0.35} metalness={0.1} />
      </mesh>

      {/* Speech bubble */}
      {isSpeaking && (
        <Html position={[0, 1.5, 0]} center>
          <div className="bg-white px-4 py-2 rounded-xl text-lg font-bold whitespace-nowrap shadow-lg">
            {text}
          </div>
        </Html>
      )}
    </group>
  );
}
