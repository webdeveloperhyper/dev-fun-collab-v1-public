"use client";

/**
 * ============================================
 * ObjectA - VRM Avatar Component
 * ============================================
 *
 * This component loads and animates a VRM 3D avatar.
 *
 * WHAT IS VRM?
 * - VRM is a 3D avatar format popular in Japan
 * - It includes bones (skeleton), expressions (face), and textures
 * - You can create VRM avatars with VRoid Studio (free)
 *
 * WHAT THIS FILE DOES:
 * 1. Loads a VRM model from /public folder
 * 2. Loads a VRMA animation file
 * 3. Plays animation when speaking
 * 4. Adds idle animations (breathing, blinking, sway)
 * 5. Shows speech bubble when talking
 *
 * HOW TO CUSTOMIZE:
 * - Change CONFIG.modelPath to use different avatar
 * - Change CONFIG.animationPath to use different animation
 * - Adjust CONFIG.position to move avatar
 * - Adjust CONFIG.scale to resize avatar
 */

import { useRef, useEffect, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, AnimationMixer, AnimationAction } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { VRMLoaderPlugin, VRM } from "@pixiv/three-vrm";
import { VRMAnimationLoaderPlugin, createVRMAnimationClip } from "@pixiv/three-vrm-animation";
import { Html } from "@react-three/drei";

// ============================================
// CONFIG - Change these values to customize!
// ============================================
const CONFIG = {
  modelPath: "/ninja-girl.vrm",           // VRM file in /public folder
  // idleAnimation: "/VRMA_05_spin.vrma", // DISABLED: using coded idle animation instead
  position: [-1.5, -2.5, 0] as [number, number, number], // [x, y, z] position
  scale: 2.3,                              // avatar size
  facingAngle: 0.4,                        // face slightly right (toward ObjectB)
};

// ============================================
// PROPS - Data passed from parent (Scene.tsx)
// ============================================
interface ObjectAProps {
  isSpeaking?: boolean;  // true when this avatar is talking
  isListening?: boolean; // true when OTHER avatar is talking
  text?: string;         // text to show in speech bubble
  animation?: string;    // VRMA file name to play
  preparingDialogue?: boolean; // dialogue button clicked, waiting for idle to finish
  onIdleReady?: () => void;    // callback when idle animation finishes
  onAnimationFinished?: () => void; // callback when gesture animation finishes
}

export function ObjectA({
  isSpeaking = false,
  isListening = false,
  text = "",
  animation = "",
  preparingDialogue = false,
  onIdleReady,
  onAnimationFinished
}: ObjectAProps) {
  // ============================================
  // STATE - Variables that can change over time
  // ============================================
  const groupRef = useRef<Group>(null);                              // reference to 3D group
  const [vrm, setVrm] = useState<VRM | null>(null);                  // loaded VRM model
  const [mixer, setMixer] = useState<AnimationMixer | null>(null);   // controls animations
  // const idleAction = useRef<AnimationAction | null>(null);           // idle animation - UNUSED: using coded idle instead of VRMA idle
  const gestureAction = useRef<AnimationAction | null>(null);        // current gesture animation
  const currentAnimationFile = useRef<string>("");                   // currently loaded animation file

  // ============================================
  // LOAD VRM MODEL
  // Runs once when component mounts
  // ============================================
  useEffect(() => {
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser)); // add VRM support

    loader.load(
      CONFIG.modelPath,
      (gltf) => {
        const loadedVrm = gltf.userData.vrm as VRM;
        setVrm(loadedVrm);

        // AnimationMixer is needed to play animations
        const newMixer = new AnimationMixer(loadedVrm.scene);
        setMixer(newMixer);
      },
      undefined,
      (error) => console.error("Error loading VRM:", error)
    );
  }, []);

  // ============================================
  // LOAD IDLE ANIMATION - DISABLED
  // Using simple coded animations (breathing, sway, blink) instead
  // ============================================
  // useEffect(() => {
  //   if (!vrm || !mixer) return;
  //
  //   const loader = new GLTFLoader();
  //   loader.register((parser) => new VRMAnimationLoaderPlugin(parser));
  //
  //   loader.load(
  //     CONFIG.idleAnimation,
  //     (gltf) => {
  //       const vrmAnimation = gltf.userData.vrmAnimations?.[0];
  //       if (vrmAnimation) {
  //         const clip = createVRMAnimationClip(vrmAnimation, vrm);
  //         const action = mixer.clipAction(clip);
  //         action.setLoop(2201, Infinity); // LoopRepeat
  //         action.setEffectiveWeight(1);
  //         action.play();
  //         idleAction.current = action;
  //       }
  //     },
  //     undefined,
  //     (error) => console.error("Error loading idle VRMA:", error)
  //   );
  // }, [vrm, mixer]);

  // ============================================
  // LOAD GESTURE ANIMATION DYNAMICALLY
  // Loads the animation file specified in props
  // ============================================
  useEffect(() => {
    if (!vrm || !mixer || !animation || !isSpeaking) return;

    // If this animation is already loaded, replay it
    if (currentAnimationFile.current === animation && gestureAction.current) {
      gestureAction.current.reset().setEffectiveWeight(1).fadeIn(0.3).play();

      // Listen for when animation finishes (Scene.tsx has timeout as backup)
      const onFinished = (e: any) => {
        if (e.action === gestureAction.current && onAnimationFinished) {
          onAnimationFinished();
          mixer.removeEventListener('finished', onFinished);
        }
      };
      mixer.addEventListener('finished', onFinished);

      return () => {
        mixer.removeEventListener('finished', onFinished);
      };
    }

    const loader = new GLTFLoader();
    loader.register((parser) => new VRMAnimationLoaderPlugin(parser));

    loader.load(
      `/${animation}`,
      (gltf) => {
        const vrmAnimation = gltf.userData.vrmAnimations?.[0];
        if (vrmAnimation) {
          const clip = createVRMAnimationClip(vrmAnimation, vrm);
          const action = mixer.clipAction(clip);
          action.setLoop(2202, 1); // LoopOnce
          action.clampWhenFinished = true;

          gestureAction.current = action;
          currentAnimationFile.current = animation;

          action.reset().setEffectiveWeight(1).fadeIn(0.3).play();

          // Listen for when animation finishes (Scene.tsx has timeout as backup)
          const onFinished = (e: any) => {
            if (e.action === action && onAnimationFinished) {
              onAnimationFinished();
              mixer.removeEventListener('finished', onFinished);
            }
          };
          mixer.addEventListener('finished', onFinished);
        }
      },
      undefined,
      (error) => console.error("Error loading gesture VRMA:", error)
    );

    return () => {
      // Cleanup listener if component unmounts during animation
      if (mixer) {
        const cleanupListener = (e: any) => {
          if (e.action === gestureAction.current) {
            mixer.removeEventListener('finished', cleanupListener);
          }
        };
        mixer.removeEventListener('finished', cleanupListener);
      }
    };
  }, [vrm, mixer, animation, isSpeaking, onAnimationFinished]);

  // ============================================
  // PREPARE FOR DIALOGUE - COMMENTED OUT
  // (Not needed when using coded idle instead of VRMA idle)
  // ============================================
  useEffect(() => {
    if (!preparingDialogue) return;

    // Just notify immediately since we're using coded idle
    if (onIdleReady) {
      onIdleReady();
    }
  }, [preparingDialogue, onIdleReady]);

  // useEffect(() => {
  //   if (!preparingDialogue || !idleAction.current || !mixer) return;
  //
  //   // Change idle to play only once more
  //   idleAction.current.setLoop(2202, 1); // LoopOnce
  //   idleAction.current.clampWhenFinished = true;
  //
  //   // Listen for when animation finishes
  //   const onFinished = (e: any) => {
  //     if (e.action === idleAction.current && onIdleReady) {
  //       onIdleReady();
  //       mixer.removeEventListener('finished', onFinished);
  //     }
  //   };
  //
  //   mixer.addEventListener('finished', onFinished);
  //
  //   return () => {
  //     mixer.removeEventListener('finished', onFinished);
  //   };
  // }, [preparingDialogue, mixer, onIdleReady]);

  // ============================================
  // IDLE/GESTURE CONTROL - COMMENTED OUT
  // (Using coded idle animations instead of VRMA idle)
  // ============================================
  useEffect(() => {
    // Just handle gesture fade out when switching states
    if (isListening && gestureAction.current && gestureAction.current.isRunning()) {
      gestureAction.current.fadeOut(0.6);
    }

    // Fade out gesture when done speaking
    if (!isSpeaking && !isListening && gestureAction.current && gestureAction.current.isRunning()) {
      gestureAction.current.fadeOut(0.8);
    }
  }, [isSpeaking, isListening]);

  // useEffect(() => {
  //   if (!idleAction.current) return;
  //
  //   const dialogueActive = isSpeaking || isListening;
  //
  //   // When dialogue is not active, return to idle
  //   if (!dialogueActive) {
  //     if (gestureAction.current && gestureAction.current.isRunning()) {
  //       gestureAction.current.fadeOut(0.8);
  //     }
  //
  //     // Restart idle animation with looping
  //     idleAction.current.setLoop(2201, Infinity); // LoopRepeat
  //     idleAction.current.clampWhenFinished = false;
  //     idleAction.current.reset();
  //     idleAction.current.fadeIn(0.8);
  //     idleAction.current.play();
  //     return;
  //   }
  //
  //   // Stop idle animation during dialogue
  //   idleAction.current.stop();
  //
  //   // When switching from speaking to listening, smoothly fade out gesture
  //   if (isListening && gestureAction.current && gestureAction.current.isRunning()) {
  //     gestureAction.current.fadeOut(0.6);
  //   }
  // }, [isSpeaking, isListening]);

  // ============================================
  // SET ARM POSE (idle position)
  // Lowers arms by 70 degrees
  // ============================================
  useEffect(() => {
    if (!vrm?.humanoid) return;

    // Convert degrees to radians (Three.js uses radians)
    // Formula: radians = degrees * (PI / 180)
    const angle = 70 * (Math.PI / 180);

    // VRM bones: leftUpperArm, rightUpperArm, head, spine, etc.
    const leftArm = vrm.humanoid.getNormalizedBoneNode("leftUpperArm");
    const rightArm = vrm.humanoid.getNormalizedBoneNode("rightUpperArm");

    // rotation.z = rotate around Z axis (sideways)
    if (leftArm) leftArm.rotation.z = -angle;  // negative = down for left
    if (rightArm) rightArm.rotation.z = angle; // positive = down for right
  }, [vrm]);

  // ============================================
  // HAPPY EXPRESSION WHEN SPEAKING
  // ============================================
  useEffect(() => {
    if (vrm?.expressionManager) {
      // VRM expressions: happy, angry, sad, relaxed, surprised, blink, aa, ih, ou, ee, oh
      // setValue(name, weight) - weight is 0 to 1
      vrm.expressionManager.setValue("happy", isSpeaking ? 1 : 0);
    }
  }, [vrm, isSpeaking]);

  // ============================================
  // RANDOM BLINK
  // Blinks every 3-5 seconds
  // ============================================
  useEffect(() => {
    if (!vrm?.expressionManager) return;

    const blink = () => {
      vrm.expressionManager.setValue("blink", 1); // close eyes
      setTimeout(() => vrm.expressionManager.setValue("blink", 0), 150); // open after 150ms
    };

    // setInterval runs function repeatedly
    // 3000 + random * 2000 = between 3000ms and 5000ms
    const interval = setInterval(blink, 3000 + Math.random() * 2000);
    return () => clearInterval(interval); // cleanup when component unmounts
  }, [vrm]);

  // ============================================
  // FRAME LOOP - Runs every frame (~60 times/sec)
  // This is where continuous animations happen
  // ============================================
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime; // time since start (in seconds)

    // ------------------------------------------
    // BREATHING + SWAY (idle animation)
    // Math.sin() creates smooth wave: -1 to 1
    // ------------------------------------------
    if (vrm?.scene) {
      // scale.y oscillates between 0.95 and 1.05 (breathing)
      vrm.scene.scale.y = 1 + Math.sin(t * 2) * 0.01;
      // rotation.z oscillates (swaying)
      vrm.scene.rotation.z = Math.sin(t * 0.5) * 0.02;
    }

    // ------------------------------------------
    // LIP SYNC (mouth moves when speaking)
    // ------------------------------------------
    if (vrm?.expressionManager) {
      if (isSpeaking) {
        // Fast oscillation for mouth open/close
        // (sin + 1) / 2 converts -1~1 to 0~1
        const mouthOpen = (Math.sin(t * 15) + 1) / 2;
        vrm.expressionManager.setValue("aa", mouthOpen * 0.6); // "aa" = mouth open
      } else {
        vrm.expressionManager.setValue("aa", 0);
      }
    }

    // ------------------------------------------
    // ARM GESTURE (raise arm when speaking) - COMMENTED OUT
    // This interferes with VRMA gesture animations which control arms
    // ------------------------------------------
    // if (vrm?.humanoid) {
    //   const rightArm = vrm.humanoid.getNormalizedBoneNode("rightUpperArm");
    //   if (rightArm) {
    //     const raisedAngle = -120 * (Math.PI / 180);
    //     const targetAngle = isSpeaking ? raisedAngle : 0;
    //     // Smooth transition: move 10% toward target each frame
    //     rightArm.rotation.x += (targetAngle - rightArm.rotation.x) * 0.1;
    //   }
    // }

    // ------------------------------------------
    // NOD WHEN LISTENING (other avatar speaks)
    // ------------------------------------------
    if (vrm?.humanoid) {
      const head = vrm.humanoid.getNormalizedBoneNode("head");
      if (head) {
        if (isListening) {
          head.rotation.x = Math.sin(t * 4) * 0.15; // nodding up/down
        } else {
          head.rotation.x *= 0.9; // smoothly return to neutral
        }
      }
    }

    // ------------------------------------------
    // UPDATE SYSTEMS (required every frame)
    // ------------------------------------------
    if (mixer) mixer.update(delta);  // update animations
    if (vrm) vrm.update(delta);      // update VRM internals
  });

  // ============================================
  // RENDER - What appears in the 3D scene
  // ============================================
  return (
    <group ref={groupRef} position={CONFIG.position} scale={CONFIG.scale} rotation={[0, CONFIG.facingAngle, 0]}>
      {/* The VRM model */}
      {vrm && <primitive object={vrm.scene} />}

      {/* Speech bubble (only shows when speaking) */}
      {isSpeaking && (
        <Html position={[0, 1.7, 0]} center>
          <div className="bg-white px-4 py-2 rounded-xl text-lg font-bold whitespace-nowrap shadow-lg">
            {text}
          </div>
        </Html>
      )}
    </group>
  );
}
