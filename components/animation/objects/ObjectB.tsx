"use client";

import { useRef, useEffect, useState } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Group,
  AnimationMixer,
  AnimationAction,
  LoopRepeat,
  LoopOnce,
  AnimationActionLoopStyles,
} from "three";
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

  idleAnimation: "/VRMA_06_model_pose.vrma",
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

  const idleAction = useRef<AnimationAction | null>(null);
  const helloAction = useRef<AnimationAction | null>(null);
  const byeAction = useRef<AnimationAction | null>(null);

  const activeGesture = useRef<"hello" | "goodbye" | null>(null);

  /* ============================================
     LOAD VRM
  ============================================ */
  useEffect(() => {
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));

    loader.load(CONFIG.modelPath, (gltf) => {
      const loadedVrm = gltf.userData.vrm as VRM;

      loadedVrm.scene.traverse((o) => {
        o.frustumCulled = false;
      });

      setVrm(loadedVrm);
      setMixer(new AnimationMixer(loadedVrm.scene));
    });
  }, []);

  /* ============================================
     LOAD VRMA ANIMATIONS
  ============================================ */
  useEffect(() => {
    if (!vrm || !mixer) return;

    const loader = new GLTFLoader();
    loader.register((parser) => new VRMAnimationLoaderPlugin(parser));

    const loadAction = (
      path: string,
      loop: AnimationActionLoopStyles,
      onLoad: (a: AnimationAction) => void,
    ) => {
      loader.load(path, (gltf) => {
        const anim = gltf.userData.vrmAnimations?.[0];
        if (!anim) return;

        const clip = createVRMAnimationClip(anim, vrm);
        const action = mixer.clipAction(clip);

        action.enabled = true;
        action.setLoop(loop, loop === LoopRepeat ? Infinity : 1);
        action.clampWhenFinished = true;

        onLoad(action);
      });
    };

    loadAction(CONFIG.idleAnimation, LoopRepeat, (a) => {
      idleAction.current = a;
      a.setEffectiveWeight(1);
      a.play();
    });

    loadAction(CONFIG.helloAnimation, LoopOnce, (a) => {
      helloAction.current = a;
    });

    loadAction(CONFIG.goodbyeAnimation, LoopOnce, (a) => {
      byeAction.current = a;
    });
  }, [vrm, mixer]);

  /* ============================================
     GESTURE CONTROL
  ============================================ */
  useEffect(() => {
    if (!idleAction.current) return;

    const lower = text.toLowerCase();

    if (!isSpeaking) {
      activeGesture.current = null;

      helloAction.current?.fadeOut(0.3);
      byeAction.current?.fadeOut(0.3);

      idleAction.current.setEffectiveWeight(1);
      return;
    }

    idleAction.current.setEffectiveWeight(0.3);

    if (lower.includes("hello") && activeGesture.current !== "hello") {
      activeGesture.current = "hello";
      helloAction.current?.reset().setEffectiveWeight(1).fadeIn(0.25).play();
    }

    if (lower.includes("goodbye") && activeGesture.current !== "goodbye") {
      activeGesture.current = "goodbye";
      byeAction.current?.reset().setEffectiveWeight(1).fadeIn(0.25).play();
    }
  }, [isSpeaking, text]);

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

    // subtle idle personality
    if (vrm?.humanoid && !isSpeaking) {
      const head = vrm.humanoid.getNormalizedBoneNode("head");
      if (head) head.rotation.z = Math.sin(t * 1.2) * 0.05;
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
