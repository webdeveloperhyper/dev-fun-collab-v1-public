"use client";

import { useRef, useEffect, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Group } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { VRMLoaderPlugin, VRM } from "@pixiv/three-vrm";

// ObjectA constants - customize these!
const CONFIG = {
  modelPath: "/ninja-girl.vrm",
  position: [-2, -1.5, 0] as [number, number, number],
  scale: 1.5,
  rotationSpeed: 0.005,
};

export function ObjectA() {
  const groupRef = useRef<Group>(null);
  const [vrm, setVrm] = useState<VRM | null>(null);

  useEffect(() => {
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));

    loader.load(
      CONFIG.modelPath,
      (gltf) => {
        const loadedVrm = gltf.userData.vrm as VRM;
        setVrm(loadedVrm);
      },
      undefined,
      (error) => console.error("Error loading VRM:", error)
    );
  }, []);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += CONFIG.rotationSpeed;
    }
    if (vrm) {
      vrm.update(delta);
    }
  });

  return (
    <group ref={groupRef} position={CONFIG.position} scale={CONFIG.scale}>
      {vrm && <primitive object={vrm.scene} />}
    </group>
  );
}
