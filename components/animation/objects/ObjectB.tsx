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
  modelPath: "/Elizabeth.vrm",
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
  const [isSighing, setIsSighing] = useState(false);

  const gestureAction = useRef<AnimationAction | null>(null);
  const currentAnimationFile = useRef<string>("");

  const isSighLine =
    text.includes("concerns me") ||
    text.includes("long week") ||
    text.includes("none of what");

  useEffect(() => {
    if (isSpeaking && isSighLine) {
      setIsSighing(true);

      const timeout = setTimeout(() => {
        setIsSighing(false);
      }, 900); // sigh duration

      return () => clearTimeout(timeout);
    }
  }, [isSpeaking, isSighLine]);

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

    if (gestureAction.current) {
      gestureAction.current.stop();
      gestureAction.current = null;
    }

    loader.load(`/${animation}`, (gltf) => {
      const anim = gltf.userData.vrmAnimations?.[0];
      if (!anim) return;

      const clip = createVRMAnimationClip(anim, vrm);
      const action = mixer.clipAction(clip);

      action.setLoop(LoopOnce, 1);
      action.clampWhenFinished = false;

      gestureAction.current = action;
      currentAnimationFile.current = animation;

      action.reset().fadeIn(0.25).play();

      const onFinished = (e: any) => {
        if (e.action === action && onAnimationFinished) {
          onAnimationFinished();
          mixer.removeEventListener("finished", onFinished);
        }
      };

      mixer.addEventListener("finished", onFinished);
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
      if (isSighing) {
        // half closed eyes
        exp.setValue("blink", 0.4);

        // soft open mouth (exhale)
        exp.setValue("aa", 0.2);

        // reduce happy expression
        exp.setValue("happy", 0.1);
      } else {
        exp.setValue("happy", isSpeaking ? 1 : 0);
        exp.setValue("aa", isSpeaking ? ((Math.sin(t * 15) + 1) / 2) * 0.6 : 0);
      }
    }

    if (vrm?.humanoid) {
      const head = vrm.humanoid.getNormalizedBoneNode("head");

      if (head) {
        if (isSighing) {
          head.rotation.x = 0.18; // tilt forward
        } else {
          head.rotation.x *= 0.9; // smoothly return
        }
      }
    }

    if (vrm?.scene && !isSpeaking) {
      vrm.scene.scale.y = 1 + Math.sin(t * 2) * 0.01;
      vrm.scene.rotation.z = Math.sin(t * 0.5) * 0.02;
    }

    mixer?.update(delta);
    vrm?.update(delta);
  });

  useEffect(() => {
    if (!isSpeaking && gestureAction.current) {
      gestureAction.current.fadeOut(0.5); // smooth blend
      setTimeout(() => {
        gestureAction.current?.stop();
        gestureAction.current = null;
      }, 500);
    }
  }, [isSpeaking]);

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
          <div className="bg-white text-gray-700 px-4 py-2 rounded-xl text-lg font-bold whitespace-nowrap shadow-lg">
            {text}
          </div>
        </Html>
      )}
    </group>
  );
}
