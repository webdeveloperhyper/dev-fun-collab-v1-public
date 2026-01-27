"use client";

/**
 * ============================================
 * Scene - Main 3D Canvas & Dialogue Controller
 * ============================================
 *
 * This is the MAIN FILE that orchestrates everything.
 * It contains the 3D canvas, lighting, and dialogue logic.
 *
 * WHAT THIS FILE DOES:
 * 1. Creates the 3D canvas (using React Three Fiber)
 * 2. Sets up lighting (ambient, directional, point)
 * 3. Renders both avatars (ObjectA and ObjectB)
 * 4. Controls the dialogue flow (who speaks when)
 *
 * HOW DIALOGUE WORKS:
 * - DIALOGUE array contains the script
 * - playDialogue() loops through each line
 * - Sets currentSpeaker to "A" or "B"
 * - ObjectA and ObjectB react based on their props
 *
 * HOW TO ADD MORE DIALOGUE:
 * Just add more lines to the DIALOGUE array below!
 */

import { useState, useCallback, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { ObjectA } from "./objects/ObjectA";
import { ObjectB } from "./objects/ObjectB";

// ============================================
// SCENE CONFIG - Adjust these to customize the scene
// ============================================
const SCENE = {
  background: "#0f172a",  // dark blue background color
  camera: {
    position: [0, 0, 8] as [number, number, number], // [x, y, z] - how far camera is
    fov: 50, // field of view (lower = more zoom)
  },
  lights: {
    ambient: 0.5,     // overall brightness (0-1)
    directional: 1,   // sun-like light intensity
    point: 0.5,       // point light intensity
  },
};

// ============================================
// DIALOGUE SCRIPT - Add your conversation here!
// ============================================
// speaker: "A" = ObjectA (left), "B" = ObjectB (right)
// text: what appears in speech bubble
// animation: VRMA file name to play
const DIALOGUE = [
  { speaker: "A", text: "Hello!", animation: "VRMA_03_peace_sign.vrma" },
  { speaker: "B", text: "Hello!", animation: "VRMA_04_shoot.vrma" },
  { speaker: "A", text: "I'm Web Developer Hyper.", animation: "VRMA_06_model_pose.vrma" },
  { speaker: "A", text: "I like to make fun things.", animation: "VRMA_01_show_full_body.vrma" },
  { speaker: "A", text: "Goodbye!", animation: "VRMA_07_greeting.vrma" },
  { speaker: "B", text: "Goodbye!", animation: "VRMA_03_peace_sign.vrma" },
  // Add more lines here:
  // { speaker: "A", text: "Nice to meet you!", animation: "VRMA_03_peace_sign.vrma" },
  // { speaker: "B", text: "Nice to meet you too!", animation: "VRMA_07_greeting.vrma" },
];

export function Scene() {
  // ============================================
  // STATE - Variables that change during dialogue
  // ============================================
  const [currentSpeaker, setCurrentSpeaker] = useState<"A" | "B" | null>(null); // who is talking now
  const [currentText, setCurrentText] = useState<string>("");                   // what they're saying
  const [currentAnimation, setCurrentAnimation] = useState<string>("");         // which VRMA to play
  const [isPlaying, setIsPlaying] = useState(false);                            // is dialogue running?
  const [preparingDialogue, setPreparingDialogue] = useState(false);            // waiting for idle to finish
  const idleReadyResolve = useRef<(() => void) | null>(null);                   // callback when idle finishes
  const animationFinishedResolve = useRef<(() => void) | null>(null);           // callback when animation finishes (ObjectA)
  const animationFinishedResolveB = useRef<(() => void) | null>(null);          // callback for ObjectB (timeout-based)

  // ============================================
  // IDLE READY CALLBACK
  // Called by ObjectA when idle animation finishes
  // ============================================
  const onIdleReady = useCallback(() => {
    if (idleReadyResolve.current) {
      idleReadyResolve.current();
      idleReadyResolve.current = null;
    }
  }, []);

  // ============================================
  // ANIMATION FINISHED CALLBACK (ObjectA)
  // Called by ObjectA when gesture animation finishes
  // ============================================
  const onAnimationFinished = useCallback(() => {
    if (animationFinishedResolve.current) {
      animationFinishedResolve.current();
      animationFinishedResolve.current = null;
    }
  }, []);

  // ============================================
  // ANIMATION FINISHED CALLBACK (ObjectB)
  // Uses timeout since ObjectB doesn't have callback yet
  // ============================================
  const onAnimationFinishedB = useCallback(() => {
    // Wait 2 seconds then resolve (temporary until friend implements callback)
    setTimeout(() => {
      if (animationFinishedResolveB.current) {
        animationFinishedResolveB.current();
        animationFinishedResolveB.current = null;
      }
    }, 2000);
  }, []);

  // ============================================
  // PLAY DIALOGUE - Runs when button is clicked
  // ============================================
  const playDialogue = useCallback(async () => {
    // Prevent starting if already playing
    if (isPlaying || preparingDialogue) return;

    setPreparingDialogue(true);

    // Wait for idle animation to finish
    await new Promise<void>((resolve) => {
      idleReadyResolve.current = resolve;
    });

    setPreparingDialogue(false);
    setIsPlaying(true);

    // Loop through each line in the script
    for (const line of DIALOGUE) {
      // Set who is speaking, what they say, and which animation to play
      setCurrentSpeaker(line.speaker as "A" | "B");
      setCurrentText(line.text);
      setCurrentAnimation(line.animation);

      // Wait for animation to finish
      // ObjectA uses callback, ObjectB uses timeout
      if (line.speaker === "A") {
        await new Promise<void>((resolve) => {
          animationFinishedResolve.current = resolve;
        });
      } else {
        // ObjectB - use timeout-based callback
        onAnimationFinishedB();
        await new Promise<void>((resolve) => {
          animationFinishedResolveB.current = resolve;
        });
      }

      // Clear speaker (pause between lines)
      setCurrentSpeaker(null);
      setCurrentText("");
      setCurrentAnimation("");

      // Wait 0.5 seconds between speakers
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    // Dialogue finished
    setIsPlaying(false);
  }, [isPlaying, preparingDialogue, onAnimationFinishedB]);

  // ============================================
  // RENDER - The actual UI and 3D scene
  // ============================================
  return (
    <div className="w-screen h-screen" style={{ background: SCENE.background }}>
      {/* ----------------------------------------
          START BUTTON - Click to play dialogue
          ---------------------------------------- */}
      <button
        onClick={playDialogue}
        disabled={isPlaying || preparingDialogue}
        className={`absolute top-5 left-1/2 -translate-x-1/2 z-10 px-6 py-3 text-base text-white rounded-lg ${
          isPlaying || preparingDialogue ? "bg-gray-500 cursor-not-allowed" : "bg-indigo-600 cursor-pointer"
        }`}
      >
        {preparingDialogue ? "Preparing..." : isPlaying ? "Playing..." : "Start Dialogue"}
      </button>

      {/* ----------------------------------------
          3D CANVAS - Everything 3D goes inside here
          ---------------------------------------- */}
      <Canvas camera={{ position: SCENE.camera.position, fov: SCENE.camera.fov }}>
        {/* ---- LIGHTING ----
            Without lights, everything is black!
            - ambientLight: soft overall light
            - directionalLight: like the sun (casts shadows)
            - pointLight: like a light bulb
        */}
        <ambientLight intensity={SCENE.lights.ambient} />
        <directionalLight position={[10, 10, 5]} intensity={SCENE.lights.directional} />
        <pointLight position={[-10, -10, -5]} intensity={SCENE.lights.point} />

        {/* ---- AVATARS ----
            ObjectA: left avatar (you)
            ObjectB: right avatar (friend)

            Props explained:
            - isSpeaking: true when THIS avatar is talking
            - isListening: true when OTHER avatar is talking (ObjectA only)
            - text: what to show in speech bubble
        */}
        <ObjectA
          isSpeaking={currentSpeaker === "A"}
          isListening={currentSpeaker === "B"}
          text={currentText}
          animation={currentSpeaker === "A" ? currentAnimation : ""}
          preparingDialogue={preparingDialogue}
          onIdleReady={onIdleReady}
          onAnimationFinished={onAnimationFinished}
        />
        <ObjectB
          isSpeaking={currentSpeaker === "B"}
          text={currentText}
        />

        {/* ---- CAMERA CONTROLS ----
            OrbitControls lets you drag to rotate the view
            - Left click + drag: rotate
            - Right click + drag: pan
            - Scroll: zoom
            - enableDamping: smooth movement
        */}
        <OrbitControls enableDamping dampingFactor={0.05} />
      </Canvas>
    </div>
  );
}
