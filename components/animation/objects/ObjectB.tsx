"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Mesh } from "three";

// ObjectB constants - customize these!
const CONFIG = {
  color: "#06b6d4",
  position: [2, 0, 0] as [number, number, number],
  rotationSpeed: 0.01,
};

export function ObjectB() {
  const meshRef = useRef<Mesh>(null);

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.x -= CONFIG.rotationSpeed;
      meshRef.current.rotation.z += CONFIG.rotationSpeed * 0.5;
    }
  });

  return (
    <mesh ref={meshRef} position={CONFIG.position}>
      <torusGeometry args={[0.5, 0.2, 16, 32]} />
      <meshStandardMaterial color={CONFIG.color} />
    </mesh>
  );
}
