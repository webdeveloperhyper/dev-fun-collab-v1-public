"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { ObjectA } from "./objects/ObjectA";
import { ObjectB } from "./objects/ObjectB";

// Scene constants
const SCENE = {
  background: "#0f172a",
  camera: {
    position: [0, 0, 8] as [number, number, number],
    fov: 50,
  },
  lights: {
    ambient: 0.5,
    directional: 1,
    point: 0.5,
  },
};

export function Scene() {
  return (
    <div style={{ width: "100vw", height: "100vh", background: SCENE.background }}>
      <Canvas camera={{ position: SCENE.camera.position, fov: SCENE.camera.fov }}>
        {/* Lighting */}
        <ambientLight intensity={SCENE.lights.ambient} />
        <directionalLight position={[10, 10, 5]} intensity={SCENE.lights.directional} />
        <pointLight position={[-10, -10, -5]} intensity={SCENE.lights.point} />

        {/* Objects */}
        <ObjectA />
        <ObjectB />

        {/* Controls */}
        <OrbitControls enableDamping dampingFactor={0.05} />
      </Canvas>
    </div>
  );
}
