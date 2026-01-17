"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Mesh } from "three";

// ObjectA constants - customize these!
const CONFIG = {
  color: "#4f46e5",
  position: [-2, 0, 0] as [number, number, number],
  rotationSpeed: 0.01,
};

export function ObjectA() {
  const meshRef = useRef<Mesh>(null);

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.x += CONFIG.rotationSpeed;
      meshRef.current.rotation.y += CONFIG.rotationSpeed * 0.5;
    }
  });

  return (
    <mesh ref={meshRef} position={CONFIG.position}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={CONFIG.color} />
    </mesh>
  );
}
