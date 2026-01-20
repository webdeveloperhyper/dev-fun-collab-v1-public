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

  /* ------------------ Load VRM ------------------ */
  useEffect(() => {
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));

    loader.load(
      CONFIG.modelPath,
      (gltf) => {
        const loadedVrm = gltf.userData.vrm as VRM;

        // Prevent frustum culling bugs
        loadedVrm.scene.traverse((obj) => {
          obj.frustumCulled = false;
        });

        setVrm(loadedVrm);
      },
      undefined,
      (error) => console.error("Error loading VRM:", error),
    );
  }, []);

  /* ------------------ Idle pose (arms down) ------------------ */
  useEffect(() => {
    if (!vrm?.humanoid) return;

    const angle = 70 * (Math.PI / 180);

    const leftArm = vrm.humanoid.getNormalizedBoneNode("leftUpperArm");
    const rightArm = vrm.humanoid.getNormalizedBoneNode("rightUpperArm");

    if (leftArm) leftArm.rotation.z = -angle;
    if (rightArm) rightArm.rotation.z = angle;
  }, [vrm]);

  /* ------------------ Smile when speaking ------------------ */
  useEffect(() => {
    if (!vrm?.expressionManager) return;
    vrm.expressionManager.setValue("happy", isSpeaking ? 1 : 0);
  }, [vrm, isSpeaking]);

  /* ------------------ Random blink ------------------ */
  useEffect(() => {
    if (!vrm?.expressionManager) return;

    const blink = () => {
      vrm.expressionManager.setValue("blink", 1);
      setTimeout(() => vrm.expressionManager.setValue("blink", 0), 140);
    };

    const interval = setInterval(blink, 3000 + Math.random() * 2000);
    return () => clearInterval(interval);
  }, [vrm]);

  /* ------------------ Frame loop ------------------ */
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    /* Scene rotation */
    if (groupRef.current) {
      groupRef.current.rotation.y += CONFIG.rotationSpeed;
    }

    /* Breathing + sway */
    if (vrm?.scene) {
      vrm.scene.scale.y = 1 + Math.sin(t * 2) * 0.04;
      vrm.scene.rotation.z = Math.sin(t * 0.5) * 0.08;
    }

    /* Lip sync */
    if (vrm?.expressionManager) {
      if (isSpeaking) {
        const mouthOpen = (Math.sin(t * 15) + 1) / 2;
        vrm.expressionManager.setValue("aa", mouthOpen * 0.6);
      } else {
        vrm.expressionManager.setValue("aa", 0);
      }
    }

    /* Natural right-hand speaking gesture (FIXED AXES) */
    if (vrm?.humanoid) {
      const upperArm = vrm.humanoid.getNormalizedBoneNode("rightUpperArm");
      const lowerArm = vrm.humanoid.getNormalizedBoneNode("rightLowerArm");

      if (upperArm) {
        const target = isSpeaking ? -0.8 : 0; // downward
        upperArm.rotation.z += (target - upperArm.rotation.z) * 0.1;
        upperArm.rotation.y = isSpeaking ? Math.sin(t * 4) * 0.05 : 0;
      }

      if (lowerArm) {
        const bend = isSpeaking ? -0.6 : 0; // elbow bend
        lowerArm.rotation.z += (bend - lowerArm.rotation.z) * 0.1;
      }
    }

    /* Subtle head response */
    if (vrm?.humanoid) {
      const head = vrm.humanoid.getNormalizedBoneNode("head");
      if (head) {
        head.rotation.x = isSpeaking
          ? Math.sin(t * 4) * 0.08
          : head.rotation.x * 0.9;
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
