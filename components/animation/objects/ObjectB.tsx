"use client";

import { useRef, useEffect, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, AnimationMixer, AnimationAction, LoopOnce } from "three";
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
  animation?: string;
  onAnimationFinished?: () => void;
}

/* ============================================
   COMPONENT
============================================ */
export function ObjectB({
  isSpeaking = false,
  text = "",
  animation = "",
  onAnimationFinished,
}: ObjectBProps) {
  const groupRef = useRef<Group>(null);

  const [vrm, setVrm] = useState<VRM | null>(null);
  const [mixer, setMixer] = useState<AnimationMixer | null>(null);

  const gestureAction = useRef<AnimationAction | null>(null);
  const currentAnimationFile = useRef<string>("");

  /* ============================================
     LOAD VRM
  ============================================ */
  useEffect(() => {
    const loader = new GLTFLoader();
    loader.register((parser: any) => new VRMLoaderPlugin(parser));

    loader.load(CONFIG.modelPath, (gltf) => {
      const loaded = gltf.userData.vrm as VRM;
      loaded.scene.traverse((o: any) => (o.frustumCulled = false));
      setVrm(loaded);
      setMixer(new AnimationMixer(loaded.scene));
    });
  }, []);
  useEffect(() => {
    if (!vrm?.humanoid) return;

    const angle = 70 * (Math.PI / 180);

    const leftArm = vrm.humanoid.getNormalizedBoneNode("leftUpperArm");
    const rightArm = vrm.humanoid.getNormalizedBoneNode("rightUpperArm");

    if (leftArm) leftArm.rotation.z = -angle;
    if (rightArm) rightArm.rotation.z = angle;
  }, [vrm]);

  /* ============================================
     LOAD & PLAY VRMA
  ============================================ */
  useEffect(() => {
    if (!vrm || !mixer || !animation || !isSpeaking) return;

    if (currentAnimationFile.current === animation && gestureAction.current) {
      gestureAction.current.reset().play();
      return;
    }

    const loader = new GLTFLoader();
    loader.register((parser: any) => new VRMAnimationLoaderPlugin(parser));

    loader.load(`/${animation}`, (gltf) => {
      const anim = gltf.userData.vrmAnimations?.[0];
      if (!anim) return;

      const clip = createVRMAnimationClip(anim, vrm);
      const action = mixer.clipAction(clip);

      action.setLoop(LoopOnce, 1);
      action.clampWhenFinished = true;

      gestureAction.current = action;
      currentAnimationFile.current = animation;

      action.reset().fadeIn(0.25).play();

      action.reset().fadeIn(0.25).play();

      // 🔥 Resolve dialogue after gesture completes (UX-based)
      const GESTURE_DURATION = 1200; // ms – tweak if needed

      setTimeout(() => {
        onAnimationFinished?.();
      }, GESTURE_DURATION);
    });
  }, [animation, isSpeaking, vrm, mixer, onAnimationFinished]);

  /* ============================================
     BLINK
  ============================================ */
  useEffect(() => {
    const exp = vrm?.expressionManager;
    if (!exp) return;

    const blink = () => {
      exp.setValue("blink", 1);
      setTimeout(() => exp.setValue("blink", 0), 140);
    };

    const id = setInterval(blink, 3000 + Math.random() * 2000);
    return () => clearInterval(id);
  }, [vrm]);

  /* ============================================
     FRAME LOOP
  ============================================ */
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    const exp = vrm?.expressionManager;
    if (exp) {
      exp.setValue("happy", isSpeaking ? 1 : 0);
      exp.setValue("aa", isSpeaking ? ((Math.sin(t * 15) + 1) / 2) * 0.6 : 0);
    }

    mixer?.update(delta);
    vrm?.update(delta);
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
