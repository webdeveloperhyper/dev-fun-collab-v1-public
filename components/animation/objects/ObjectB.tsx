"use client";

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Mesh, Color, BufferAttribute, IcosahedronGeometry } from "three";

const CONFIG = {
  position: [2, 0, 0] as [number, number, number],
  rotationSpeed: 0.006,
  topColor: "#4f46e5", // indigo
  bottomColor: "#22d3ee", // cyan
};

export function ObjectB() {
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

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.y += CONFIG.rotationSpeed;
      meshRef.current.rotation.x += CONFIG.rotationSpeed * 0.3;
    }
  });

  return (
    <mesh ref={meshRef} geometry={geometry} position={CONFIG.position}>
      <meshStandardMaterial vertexColors roughness={0.35} metalness={0.1} />
    </mesh>
  );
}
