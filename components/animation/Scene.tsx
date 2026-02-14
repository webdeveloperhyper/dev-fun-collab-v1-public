"use client";

/**
 * ============================================
 * Scene - Main 3D Scene with Dialogue System
 * ============================================
 *
 * WHAT THIS FILE DOES:
 * 1. Sets up a 3D scene with two VRM avatars (ObjectA and ObjectB)
 * 2. Manages a dialogue system where avatars take turns speaking
 * 3. Plays animations while each avatar speaks
 * 4. Shows speech bubbles with text
 *
 * HOW THE DIALOGUE SYSTEM WORKS:
 * - Press "Start Talking" button to begin
 * - Each line in DIALOGUE array is played in sequence
 * - Avatar speaks → animation plays → wait for animation (max 4s) → next line
 * - If animation finishes early, moves to next line faster
 * - If animation takes too long, times out at 4 seconds
 */

import { useState, useCallback, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { ObjectA } from "./objects/ObjectA";
import { ObjectB } from "./objects/ObjectB";

// ============================================
// SCENE CONFIG - 3D environment settings
// ============================================
const SCENE = {
  background: "#0f172a", // dark blue background
  camera: {
    position: [0, 0, 8] as [number, number, number], // camera position [x, y, z]
    fov: 50, // field of view (how wide the camera sees)
  },
  lights: {
    ambient: 0.5, // overall brightness
    directional: 1, // sunlight-like light
    point: 0.5, // lamp-like light
  },
};

// ============================================
// DIALOGUE - Conversation script
// ============================================
// Each line has:
// - speaker: which avatar talks ("A" or "B")
// - text: what they say (shown in speech bubble)
// - animation: VRMA file to play while speaking (optional)
// - dramaticPause: pause before showing this line (optional)
const DIALOGUE = [
  {
    speaker: "A",
    text: "I'm Web Developer Hyper. I like to make fun things.",
    animation: "VRMA_03_peace_sign.vrma",
  },
  {
    speaker: "B",
    text: "Hello! I'm Itsugo. And I like turning ideas into something real.",
    animation: "VRMA_04_shoot.vrma",
  },
  {
    speaker: "A",
    text: "Let's work together and make even more fun things.",
    animation: "VRMA_02_squat.vrma",
  },
  {
    speaker: "B",
    text: "(...He’s always writing silly posts.) Umm...ok... Goodbye ig",
    animation: "VRMA_01_show_full_body.vrma",
  },
  {
    speaker: "A",
    text: "Noooo, wait! Let me show you what we can build together!",
    animation: "VRMA_07_greeting.vrma",
  },
  {
    speaker: "B",
    text: "Okay. But if this becomes a startup, I’m blaming you.",
    animation: "VRMA_06_model_pose.vrma",
  },
  {
    speaker: "A",
    text: "Brilliant idea! Let’s start our project and make something fun for everyone!",
    animation: "VRMA_05_spin.vrma",
  },
  {
    speaker: "B",
    text: "You’re very excited. That concerns me.",
    dramaticPause: true,
  },
];

export function Scene() {
  // Track current dialogue state
  const [currentSpeaker, setCurrentSpeaker] = useState<"A" | "B" | null>(null); // who's talking
  const [currentText, setCurrentText] = useState(""); // what they're saying
  const [currentAnimation, setCurrentAnimation] = useState(""); // animation file name
  const [isPlaying, setIsPlaying] = useState(false); // dialogue is running
  const [showEnding, setShowEnding] = useState(false); // show "To Be Continued"
  const [endingFadingOut, setEndingFadingOut] = useState(false); // fade out animation

  // Callback system: avatars call this when their animation finishes
  const animationFinishedResolve = useRef<(() => void) | null>(null);

  const onAnimationFinished = useCallback(() => {
    animationFinishedResolve.current?.(); // notify that animation finished
    animationFinishedResolve.current = null;
  }, []);

  const playDialogue = useCallback(async () => {
    if (isPlaying) return; // prevent multiple runs

    setShowEnding(false); // reset ending message
    setIsPlaying(true);

    // Loop through each dialogue line
    for (const line of DIALOGUE) {
      // Dramatic pause (if line has dramaticPause: true)
      if (line.dramaticPause) {
        await new Promise((r) => setTimeout(r, 500)); // wait 500ms
      }

      // Show this line: set who's speaking, what they say, and their animation
      setCurrentSpeaker(line.speaker as "A" | "B");
      setCurrentText(line.text);
      setCurrentAnimation(line.animation || "");

      // Track if animation finishes naturally (not timeout)
      let animationFinished = false;

      // Wait for EITHER:
      // 1. Avatar's animation to finish (onAnimationFinished gets called)
      // 2. 4 seconds timeout (safety limit so we don't wait forever)
      // Whichever happens first wins (Promise.race)
      await Promise.race([
        new Promise<void>((resolve) => {
          animationFinishedResolve.current = () => {
            animationFinished = true; // mark that animation finished naturally
            resolve();
          };
        }),
        new Promise<void>((resolve) => setTimeout(resolve, 4000)), // 4 second max
      ]);

      // Hide speech bubble and stop animation
      setCurrentSpeaker(null);
      setCurrentText("");
      setCurrentAnimation("");

      // Pause before next line:
      // - 500ms if animation finished normally (quick transition)
      // - 1000ms if animation timed out (give time for fade-out)
      const pauseDuration = animationFinished ? 500 : 1000;
      await new Promise((r) => setTimeout(r, pauseDuration));
    }

    setIsPlaying(false); // all done!
    setShowEnding(true); // show "To Be Continued"
    setEndingFadingOut(false); // reset fade state

    // Fade out after 3 seconds
    setTimeout(() => {
      setEndingFadingOut(true); // start fade-out animation
      // Hide completely after fade animation completes (2s)
      setTimeout(() => {
        setShowEnding(false);
        setEndingFadingOut(false);
      }, 2000);
    }, 3000);
  }, [isPlaying]);

  return (
    <div className="w-screen h-screen" style={{ background: SCENE.background }}>
      {/* Start button - positioned at top center */}
      <button
        onClick={playDialogue}
        disabled={isPlaying}
        className={`absolute top-5 left-1/2 -translate-x-1/2 z-10 px-6 py-3 rounded-lg text-white ${
          isPlaying ? "bg-gray-500" : "bg-blue-600"
        }`}
      >
        {isPlaying ? "Talking..." : "Start Talking"}
      </button>

      {/* "To Be Continued" message - shown after dialogue ends */}
      {showEnding && (
        <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
          <div
            className={`text-white text-6xl font-bold transition-opacity duration-2000 ${
              endingFadingOut ? "opacity-0" : "opacity-100"
            }`}
            style={{ transitionDuration: "2000ms" }}
          >
            To Be Continued...
          </div>
        </div>
      )}

      {/* 3D Canvas - where the avatars live */}
      <Canvas camera={SCENE.camera}>
        {/* Lights - make the scene visible */}
        <ambientLight intensity={SCENE.lights.ambient} />
        <directionalLight
          position={[10, 10, 5]}
          intensity={SCENE.lights.directional}
        />
        <pointLight position={[-10, -10, -5]} intensity={SCENE.lights.point} />

        {/* Avatar A (left side) */}
        <ObjectA
          isSpeaking={currentSpeaker === "A"}
          isListening={currentSpeaker === "B"}
          text={currentText}
          animation={currentSpeaker === "A" ? currentAnimation : ""}
          onAnimationFinished={onAnimationFinished}
        />

        {/* Avatar B (right side) */}
        <ObjectB
          isSpeaking={currentSpeaker === "B"}
          text={currentText}
          animation={currentSpeaker === "B" ? currentAnimation : ""}
          onAnimationFinished={onAnimationFinished}
        />

        {/* Camera controls - lets you rotate/zoom the view with mouse */}
        <OrbitControls enableDamping dampingFactor={0.05} />
      </Canvas>
    </div>
  );
}
