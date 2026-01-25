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

/* ============================================
   CONFIG
============================================ */
const CONFIG = {
  modelPath: "/Miku.vrm",

  // VRMA gestures
  helloAnimation: "/VRMA_04_shoot.vrma",
  goodbyeAnimation: "/VRMA_03_peace_sign.vrma",

  position: [2, -2.7, 0] as [number, number, number],
  scale: 2.3,
  facingAngle: -0.35,
};

/* ============================================
   PROPS
============================================ */
interface ObjectBProps {
  isSpeaking?: boolean;
  text?: string;
}

/* ============================================
   COMPONENT
============================================ */
export function ObjectB({ isSpeaking = false, text = "" }: ObjectBProps) {
  const groupRef = useRef<Group>(null);

  const [vrm, setVrm] = useState<VRM | null>(null);
  const [mixer, setMixer] = useState<AnimationMixer | null>(null);

  const [helloAction, setHelloAction] = useState<AnimationAction | null>(null);
  const [byeAction, setByeAction] = useState<AnimationAction | null>(null);

  /* ============================================
     LOAD VRM MODEL
  ============================================ */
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
      (err) => console.error("VRM load error:", err),
    );
  }, []);

  /* ============================================
     LOAD VRMA GESTURES
  ============================================ */
  useEffect(() => {
    if (!vrm || !mixer) return;

    const loader = new GLTFLoader();
    loader.register((parser) => new VRMAnimationLoaderPlugin(parser));

    const loadGesture = (
      path: string,
      setter: (a: AnimationAction) => void,
    ) => {
      loader.load(
        path,
        (gltf) => {
          const vrmAnim = gltf.userData.vrmAnimations?.[0];
          if (!vrmAnim) return;

          const clip = createVRMAnimationClip(vrmAnim, vrm);
          const action = mixer.clipAction(clip);

          action.setLoop(2200, 1); // LoopOnce
          action.clampWhenFinished = true;

          setter(action);
        },
        undefined,
        (err) => console.error("VRMA load error:", path, err),
      );
    };

    loadGesture(CONFIG.helloAnimation, setHelloAction);
    loadGesture(CONFIG.goodbyeAnimation, setByeAction);
  }, [vrm, mixer]);

  /* ============================================
     BASE IDLE POSE (ARMS DOWN)
  ============================================ */
  useEffect(() => {
    if (!vrm?.humanoid) return;

    const angle = 70 * (Math.PI / 180);
    const leftArm = vrm.humanoid.getNormalizedBoneNode("leftUpperArm");
    const rightArm = vrm.humanoid.getNormalizedBoneNode("rightUpperArm");

    if (leftArm) leftArm.rotation.z = -angle;
    if (rightArm) rightArm.rotation.z = angle;
  }, [vrm]);

  /* ============================================
     PLAY CORRECT GESTURE
  ============================================ */
  useEffect(() => {
    if (!helloAction || !byeAction) return;

    // stop everything first
    helloAction.stop();
    byeAction.stop();

    if (!isSpeaking) return;

    const lower = text.toLowerCase();

    if (lower.includes("hello")) {
      helloAction.reset().fadeIn(0.25).play();
    } else if (lower.includes("goodbye")) {
      byeAction.reset().fadeIn(0.25).play();
    }
  }, [isSpeaking, text, helloAction, byeAction]);

  /* ============================================
     BLINK
  ============================================ */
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

  /* ============================================
     FRAME LOOP
  ============================================ */
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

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

    /* Head tilt */
    if (vrm?.humanoid) {
      const head = vrm.humanoid.getNormalizedBoneNode("head");
      if (head) {
        head.rotation.z = isSpeaking
          ? Math.sin(t * 1.2) * 0.12
          : head.rotation.z * 0.9;
      }
    }

    /* Torso lean */
    if (vrm?.humanoid && isSpeaking) {
      const spine = vrm.humanoid.getNormalizedBoneNode("spine");
      if (spine) {
        spine.rotation.x = Math.sin(t * 2) * 0.08;
      }
    }

    if (mixer) mixer.update(delta);
    if (vrm) vrm.update(delta);
  });

  /* ============================================
     RENDER
  ============================================ */
  return (
    <group
      ref={groupRef}
      position={CONFIG.position}
      scale={CONFIG.scale}
      rotation={[0, CONFIG.facingAngle, 0]}
    >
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