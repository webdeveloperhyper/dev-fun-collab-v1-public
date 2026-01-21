"use client";

import { useRef, useEffect, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, AnimationMixer, AnimationAction } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { VRMLoaderPlugin, VRM } from "@pixiv/three-vrm";
import {
  VRMAnimationLoaderPlugin,
  createVRMAnimationClip,
} from "@pixiv/three-vrm-animation";
import { Html } from "@react-three/drei";

const CONFIG = {
  modelPath: "/Miku.vrm",
  animationPath: "/VRMA_07_greeting.vrma", // 👈 cute default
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
  const [mixer, setMixer] = useState<AnimationMixer | null>(null);
  const [speakAction, setSpeakAction] = useState<AnimationAction | null>(null);

  /* ---------- Load VRM ---------- */
  useEffect(() => {
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));

    loader.load(
      CONFIG.modelPath,
      (gltf) => {
        const loadedVrm = gltf.userData.vrm as VRM;

        loadedVrm.scene.traverse((obj) => {
          obj.frustumCulled = false;
        });

        setVrm(loadedVrm);
        setMixer(new AnimationMixer(loadedVrm.scene));
      },
      undefined,
      (err) => console.error("VRM load error", err),
    );
  }, []);

  /* ---------- Load VRMA ---------- */
  useEffect(() => {
    if (!vrm || !mixer) return;

    const loader = new GLTFLoader();
    loader.register((parser) => new VRMAnimationLoaderPlugin(parser));

    loader.load(
      CONFIG.animationPath,
      (gltf) => {
        const vrmAnim = gltf.userData.vrmAnimations?.[0];
        if (!vrmAnim) return;

        const clip = createVRMAnimationClip(vrmAnim, vrm);
        const action = mixer.clipAction(clip);
        action.setLoop(2201, Infinity); // LoopRepeat
        setSpeakAction(action);
      },
      undefined,
      (err) => console.error("VRMA load error", err),
    );
  }, [vrm, mixer]);

  /* ---------- Base idle pose (arms down) ---------- */
  useEffect(() => {
    if (!vrm?.humanoid) return;

    const angle = 70 * (Math.PI / 180);

    const leftUpperArm = vrm.humanoid.getNormalizedBoneNode("leftUpperArm");
    const rightUpperArm = vrm.humanoid.getNormalizedBoneNode("rightUpperArm");

    if (leftUpperArm) leftUpperArm.rotation.z = -angle;
    if (rightUpperArm) rightUpperArm.rotation.z = angle;
  }, [vrm]);

  /* ---------- Play / stop on speaking ---------- */
  useEffect(() => {
    if (!speakAction) return;

    if (isSpeaking) {
      speakAction.reset().fadeIn(0.25).play();
    } else {
      speakAction.fadeOut(0.25);
    }
  }, [isSpeaking, speakAction]);

  /* ---------- Blink ---------- */
  useEffect(() => {
    const expressions = vrm?.expressionManager;
    if (!expressions) return;

    const blink = () => {
      expressions.setValue("blink", 1);
      setTimeout(() => expressions.setValue("blink", 0), 140);
    };

    const interval = setInterval(blink, 3000 + Math.random() * 2000);
    return () => clearInterval(interval);
  }, [vrm]);

  /* ---------- Frame loop ---------- */
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    if (groupRef.current) {
      groupRef.current.rotation.y += CONFIG.rotationSpeed;
    }

    /* Facial expression + lip sync */
    const expressions = vrm?.expressionManager;
    if (expressions) {
      expressions.setValue("happy", isSpeaking ? 1 : 0);

      if (isSpeaking) {
        const mouth = (Math.sin(t * 15) + 1) / 2;
        expressions.setValue("aa", mouth * 0.6);
      } else {
        expressions.setValue("aa", 0);
      }
    }

    /* Subtle head motion (layered on top of VRMA) */
    if (vrm?.humanoid) {
      const head = vrm.humanoid.getNormalizedBoneNode("head");
      if (head && !isSpeaking) {
        head.rotation.x = Math.sin(t * 1.5) * 0.05;
      }
    }

    if (mixer) mixer.update(delta);
    if (vrm) vrm.update(delta);
  });

  return (
    <group ref={groupRef} position={CONFIG.position} scale={CONFIG.scale}>
      {vrm && <primitive object={vrm.scene} />}

      {isSpeaking && (
        <Html position={[0, 2, 0]} center>
          <div className="bg-white px-4 py-2 rounded-xl text-lg font-bold shadow-lg">
            {text}
          </div>
        </Html>
      )}
    </group>
  );
}
