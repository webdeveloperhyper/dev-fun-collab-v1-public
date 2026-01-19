"use client";

import { useRef, useEffect, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Group } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { VRMLoaderPlugin, VRM } from "@pixiv/three-vrm";
import { Html } from "@react-three/drei";

const CONFIG = {
  modelPath: "/Miku.vrm",
  position: [2, -1.5, 0] as [number, number, number],
  scale: 1.5,
  rotationSpeed: 0.004,
};

interface ObjectBProps {
  isSpeaking?: boolean;
  text?: string;
}

export function ObjectB({ isSpeaking = false, text = "" }: ObjectBProps) {
  const groupRef = useRef<Group>(null);
  const [vrm, setVrm] = useState<VRM | null>(null);

  // Load VRM
  useEffect(() => {
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));

    loader.load(
      CONFIG.modelPath,
      (gltf) => {
        const loadedVrm = gltf.userData.vrm as VRM;

        // Prevent culling issues
        loadedVrm.scene.traverse((obj) => {
          obj.frustumCulled = false;
        });

        setVrm(loadedVrm);
      },
      undefined,
      (error) => console.error("Error loading VRM:", error),
    );
  }, []);

  useEffect(() => {
    if (!vrm?.humanoid) return;

    const angle = 70 * (Math.PI / 180);

    const leftArm = vrm.humanoid.getNormalizedBoneNode("leftUpperArm");
    const rightArm = vrm.humanoid.getNormalizedBoneNode("rightUpperArm");

    if (leftArm) leftArm.rotation.z = -angle;
    if (rightArm) rightArm.rotation.z = angle;
  }, [vrm]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    // Idle motion
    if (groupRef.current) {
      groupRef.current.rotation.y += CONFIG.rotationSpeed;
    }

    // Speaking response (body emphasis)
    if (vrm?.scene) {
      const targetScale = isSpeaking ? 1.05 : 1;
      vrm.scene.scale.lerp(
        { x: targetScale, y: targetScale, z: targetScale } as any,
        0.1,
      );

      if (isSpeaking) {
        vrm.scene.rotation.z = Math.sin(t * 6) * 0.05;
      } else {
        vrm.scene.rotation.z *= 0.9;
      }
    }

    vrm?.update(delta);
  });

  return (
    <group ref={groupRef} position={CONFIG.position} scale={CONFIG.scale}>
      {vrm && <primitive object={vrm.scene} />}

      {/* Speech bubble */}
      {isSpeaking && (
        <Html position={[0, 2, 0]} center>
          <div className="bg-white px-4 py-2 rounded-xl text-lg font-bold whitespace-nowrap shadow-lg">
            {text}
          </div>
        </Html>
      )}
    </group>
  );
}
