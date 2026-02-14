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
import {
  VRMAnimationLoaderPlugin,
  createVRMAnimationClip,
} from "@pixiv/three-vrm-animation";
import { Html } from "@react-three/drei";

// ============================================
// CONFIG - Change these values to customize!
// ============================================
const CONFIG = {
  modelPath: "/ninja-girl.vrm", // VRM file in /public folder
  position: [-1.5, -2.5, 0] as [number, number, number], // [x, y, z] position
  scale: 2.3, // avatar size
  facingAngle: 0.4, // face slightly right (toward ObjectB)
};

// ============================================
// PROPS - Data passed from parent (Scene.tsx)
// ============================================
interface ObjectAProps {
  isSpeaking?: boolean; // true when this avatar is talking
  isListening?: boolean; // true when OTHER avatar is talking
  text?: string; // text to show in speech bubble
  animation?: string; // VRMA file name to play
  onAnimationFinished?: () => void; // callback when gesture animation finishes
}

export function ObjectA({
  isSpeaking = false,
  isListening = false,
  text = "",
  animation = "",
  onAnimationFinished,
}: ObjectAProps) {
  // ============================================
  // STATE - Variables that can change over time
  // ============================================
  const groupRef = useRef<Group>(null); // reference to 3D group
  const [vrm, setVrm] = useState<VRM | null>(null); // loaded VRM model
  const [mixer, setMixer] = useState<AnimationMixer | null>(null); // controls animations
  const gestureAction = useRef<AnimationAction | null>(null); // current gesture animation
  const currentAnimationFile = useRef<string>(""); // currently loaded animation file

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
      (error) => console.error("Error loading VRM:", error),
    );
  }, []);

  // ============================================
  // LOAD GESTURE ANIMATION DYNAMICALLY
  // Loads the animation file specified in props
  // ============================================
  useEffect(() => {
    if (!vrm || !mixer || !animation || !isSpeaking) return;

    // If this animation is already loaded, just replay it
    if (currentAnimationFile.current === animation && gestureAction.current) {
      // Reset and play the animation again
      gestureAction.current.reset().setEffectiveWeight(1).fadeIn(0.3).play();

      // Listen for when animation finishes
      // The 'finished' event fires when the animation completes
      // Then we notify Scene.tsx via onAnimationFinished callback
      const onFinished = (e: any) => {
        if (e.action === gestureAction.current && onAnimationFinished) {
          onAnimationFinished(); // tell Scene we're done
          mixer.removeEventListener("finished", onFinished); // cleanup
        }
      };
      mixer.addEventListener("finished", onFinished);

      // Cleanup: remove listener when component unmounts or props change
      return () => {
        mixer.removeEventListener("finished", onFinished);
      };
    }

    // Need to load a new animation file
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMAnimationLoaderPlugin(parser));

    loader.load(
      `/${animation}`, // load VRMA file from /public folder
      (gltf) => {
        // Extract the animation data from the loaded file
        const vrmAnimation = gltf.userData.vrmAnimations?.[0];
        if (vrmAnimation) {
          // Convert VRMA animation to Three.js format for this specific VRM
          const clip = createVRMAnimationClip(vrmAnimation, vrm);
          const action = mixer.clipAction(clip);

          // Configure animation:
          // - setLoop(2200, 1) = play once (THREE.LoopOnce)
          // - clampWhenFinished = stay in final pose when done
          action.setLoop(2200, 1);
          action.clampWhenFinished = true;

          // Save reference so we can control it later
          gestureAction.current = action;
          currentAnimationFile.current = animation;

          // Start playing: reset → fade in (0.3s) → play
          action.reset().setEffectiveWeight(1).fadeIn(0.3).play();

          // Listen for animation completion
          const onFinished = (e: any) => {
            if (e.action === action && onAnimationFinished) {
              onAnimationFinished(); // notify Scene.tsx
              mixer.removeEventListener("finished", onFinished);
            }
          };
          mixer.addEventListener("finished", onFinished);
        }
      },
      undefined, // progress callback (not used)
      (error) => console.error("Error loading gesture VRMA:", error),
    );

    return () => {
      // Cleanup listener if component unmounts during animation
      if (mixer) {
        const cleanupListener = (e: any) => {
          if (e.action === gestureAction.current) {
            mixer.removeEventListener("finished", cleanupListener);
          }
        };
        mixer.removeEventListener("finished", cleanupListener);
      }
    };
  }, [vrm, mixer, animation, isSpeaking, onAnimationFinished]);

  // ============================================
  // GESTURE FADE OUT CONTROL
  // Smoothly transitions gestures when switching states
  // ============================================
  useEffect(() => {
    // When we start listening (other avatar speaks), fade out our gesture
    if (
      isListening &&
      gestureAction.current &&
      gestureAction.current.isRunning()
    ) {
      gestureAction.current.fadeOut(0.6); // fade out over 0.6 seconds
    }

    // When done speaking/listening, fade out gesture smoothly
    if (
      !isSpeaking &&
      !isListening &&
      gestureAction.current &&
      gestureAction.current.isRunning()
    ) {
      gestureAction.current.fadeOut(0.8); // fade out over 0.8 seconds
    }
  }, [isSpeaking, isListening]);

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
    if (leftArm) leftArm.rotation.z = -angle; // negative = down for left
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
      if (!vrm?.expressionManager) return;
      vrm.expressionManager.setValue("blink", 1); // close eyes
      setTimeout(() => {
        if (vrm?.expressionManager) {
          vrm.expressionManager.setValue("blink", 0);
        }
      }, 150); // open after 150ms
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
      // Breathing effect: scale up/down vertically
      // Math.sin(t * 2) oscillates -1 to 1 at speed of 2
      // Multiply by 0.01 to make it subtle (1% change)
      vrm.scene.scale.y = 1 + Math.sin(t * 2) * 0.01;

      // Gentle sway: rotate left and right
      // Math.sin(t * 0.5) oscillates slowly (0.5 speed)
      // Multiply by 0.02 for small rotation angle
      vrm.scene.rotation.z = Math.sin(t * 0.5) * 0.02;
    }

    // ------------------------------------------
    // LIP SYNC (mouth moves when speaking)
    // ------------------------------------------
    if (vrm?.expressionManager) {
      if (isSpeaking) {
        // Fast oscillation for mouth open/close effect
        // Math.sin(t * 15) = fast wave at speed 15
        // (sin + 1) / 2 = convert range from -1~1 to 0~1
        const mouthOpen = (Math.sin(t * 15) + 1) / 2;
        // "aa" expression = mouth open shape
        // Multiply by 0.6 to not open mouth fully (more natural)
        vrm.expressionManager.setValue("aa", mouthOpen * 0.6);
      } else {
        vrm.expressionManager.setValue("aa", 0); // close mouth
      }
    }

    // ------------------------------------------
    // NOD WHEN LISTENING (other avatar speaks)
    // ------------------------------------------
    if (vrm?.humanoid) {
      const head = vrm.humanoid.getNormalizedBoneNode("head");
      if (head) {
        if (isListening) {
          // Nod up and down while listening
          // Math.sin(t * 4) = oscillate at speed 4
          // Multiply by 0.3 for rotation angle (in radians) - deeper nod
          head.rotation.x = Math.sin(t * 4) * 0.3;
        } else {
          // Smoothly return head to neutral position
          // Multiply by 0.9 each frame = gradual decrease
          head.rotation.x *= 0.9;
        }
      }
    }

    // ------------------------------------------
    // UPDATE SYSTEMS (required every frame)
    // ------------------------------------------
    if (mixer) mixer.update(delta); // update animations
    if (vrm) vrm.update(delta); // update VRM internals
  });

  // ============================================
  // RENDER - What appears in the 3D scene
  // ============================================
  return (
    <group
      ref={groupRef}
      position={CONFIG.position}
      scale={CONFIG.scale}
      rotation={[0, CONFIG.facingAngle, 0]}
    >
      {/* The VRM model */}
      {vrm && <primitive object={vrm.scene} />}

      {/* Speech bubble (only shows when speaking) */}
      {isSpeaking && (
        <Html position={[0, 1.7, 0]} center>
          <div className="bg-white text-gray-700 px-4 py-2 rounded-xl text-lg font-bold whitespace-nowrap shadow-lg">
            {text}
          </div>
        </Html>
      )}
    </group>
  );
}
