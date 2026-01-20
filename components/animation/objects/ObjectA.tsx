"use client";

import { useRef, useEffect, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, AnimationMixer, AnimationAction } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { VRMLoaderPlugin, VRM } from "@pixiv/three-vrm";
import { VRMAnimationLoaderPlugin, createVRMAnimationClip } from "@pixiv/three-vrm-animation";
import { Html } from "@react-three/drei";

// ObjectA constants - customize these!
const CONFIG = {
  modelPath: "/ninja-girl.vrm",
  animationPath: "/VRMA_03_peace_sign.vrma",
  position: [-2, -1.5, 0] as [number, number, number],
  scale: 1.5,
  rotationSpeed: 0.005,
};

interface ObjectAProps {
  isSpeaking?: boolean;
  isListening?: boolean;
  text?: string;
}

export function ObjectA({ isSpeaking = false, isListening = false, text = "" }: ObjectAProps) {
  const groupRef = useRef<Group>(null);
  const [vrm, setVrm] = useState<VRM | null>(null);
  const [mixer, setMixer] = useState<AnimationMixer | null>(null);
  const [speakAction, setSpeakAction] = useState<AnimationAction | null>(null);

  // Load VRM model
  useEffect(() => {
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));

    loader.load(
      CONFIG.modelPath,
      (gltf) => {
        const loadedVrm = gltf.userData.vrm as VRM;
        setVrm(loadedVrm);

        // Create mixer for animations
        const newMixer = new AnimationMixer(loadedVrm.scene);
        setMixer(newMixer);
      },
      undefined,
      (error) => console.error("Error loading VRM:", error)
    );
  }, []);

  // Load VRMA animation
  useEffect(() => {
    if (!vrm || !mixer) return;

    const loader = new GLTFLoader();
    loader.register((parser) => new VRMAnimationLoaderPlugin(parser));

    loader.load(
      CONFIG.animationPath,
      (gltf) => {
        const vrmAnimation = gltf.userData.vrmAnimations?.[0];
        if (vrmAnimation) {
          const clip = createVRMAnimationClip(vrmAnimation, vrm);
          const action = mixer.clipAction(clip);
          action.setLoop(2201, Infinity); // THREE.LoopRepeat
          setSpeakAction(action);
        }
      },
      undefined,
      (error) => console.error("Error loading VRMA:", error)
    );
  }, [vrm, mixer]);

  // Play/stop animation when speaking changes
  useEffect(() => {
    if (!speakAction) return;

    if (isSpeaking) {
      speakAction.reset().fadeIn(0.3).play();
    } else {
      speakAction.fadeOut(0.3);
    }
  }, [isSpeaking, speakAction]);

  // Set arm pose (lower arms by 70 degrees)
  useEffect(() => {
    if (!vrm?.humanoid) return;

    const angle = 70 * (Math.PI / 180); // 70 degrees in radians
    const leftArm = vrm.humanoid.getNormalizedBoneNode("leftUpperArm");
    const rightArm = vrm.humanoid.getNormalizedBoneNode("rightUpperArm");

    if (leftArm) leftArm.rotation.z = -angle;
    if (rightArm) rightArm.rotation.z = angle;
  }, [vrm]);

  // Set expression when speaking changes
  useEffect(() => {
    if (vrm?.expressionManager) {
      vrm.expressionManager.setValue("happy", isSpeaking ? 1 : 0);
    }
  }, [vrm, isSpeaking]);

  // Random blink
  useEffect(() => {
    if (!vrm?.expressionManager) return;

    const blink = () => {
      vrm.expressionManager.setValue("blink", 1);
      setTimeout(() => vrm.expressionManager.setValue("blink", 0), 150);
    };

    const interval = setInterval(blink, 3000 + Math.random() * 2000);
    return () => clearInterval(interval);
  }, [vrm]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    // Breathing + Sway
    if (vrm?.scene) {
      vrm.scene.scale.y = 1 + Math.sin(t * 2) * 0.05;
      vrm.scene.rotation.z = Math.sin(t * 0.5) * 0.1;
    }

    // Lip sync when speaking
    if (vrm?.expressionManager) {
      if (isSpeaking) {
        // Oscillate mouth open/close for talking effect
        const mouthOpen = (Math.sin(t * 15) + 1) / 2; // 0 to 1, fast oscillation
        vrm.expressionManager.setValue("aa", mouthOpen * 0.6);
      } else {
        vrm.expressionManager.setValue("aa", 0);
      }
    }

    // Right arm up when speaking (front motion)
    if (vrm?.humanoid) {
      const rightArm = vrm.humanoid.getNormalizedBoneNode("rightUpperArm");
      if (rightArm) {
        const raisedAngle = -120 * (Math.PI / 180); // arm up high, front
        const targetAngle = isSpeaking ? raisedAngle : 0;
        rightArm.rotation.x += (targetAngle - rightArm.rotation.x) * 0.1; // smooth transition
      }
    }

    // Nod when listening
    if (vrm?.humanoid) {
      const head = vrm.humanoid.getNormalizedBoneNode("head");
      if (head) {
        if (isListening) {
          head.rotation.x = Math.sin(t * 4) * 0.15; // nodding
        } else {
          // Smooth return to neutral
          head.rotation.x *= 0.9;
        }
      }
    }

    if (groupRef.current) {
      groupRef.current.rotation.y += CONFIG.rotationSpeed;
    }

    // Update animation mixer
    if (mixer) {
      mixer.update(delta);
    }
    if (vrm) {
      vrm.update(delta);
    }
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
