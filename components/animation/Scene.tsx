"use client";

import { useState, useCallback, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { ObjectA } from "./objects/ObjectA";
import { ObjectB } from "./objects/ObjectB";

const SCENE = {
  background: "#0f172a",
  camera: {
    position: [0, 0, 8] as [number, number, number],
    fov: 50,
  },
  lights: {
    ambient: 0.5,
    directional: 1,
    point: 0.5,
  },
};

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
    animation: "VRMA_06_model_pose.vrma",
  },
  {
    speaker: "B",
    text: "(...He’s always writing silly posts.) Umm...ok... Goodbye ig",
    animation: "VRMA_01_show_full_body.vrma",
  },
  {
    speaker: "A",
    text: "Noooo, wait! Let me show you what we can build together!",
    animation: "VRMA_01_show_full_body.vrma",
  },
  {
    speaker: "B",
    text: "Okay. But if this becomes a startup, I’m blaming you.",
    animation: "VRMA_06_model_pose.vrma",
  },
  {
    speaker: "A",
    text: "That’s a brilliant idea! We can start our own project and make many people have fun!",
    animation: "VRMA_07_greeting.vrma",
  },
  {
    speaker: "B",
    text: "You’re very excited. That concerns me.",
    animation: "VRMA_06_model_pose.vrma",
    dramaticPause: true,
  },
];

export function Scene() {
  const [currentSpeaker, setCurrentSpeaker] = useState<"A" | "B" | null>(null);
  const [currentText, setCurrentText] = useState("");
  const [currentAnimation, setCurrentAnimation] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [preparingDialogue, setPreparingDialogue] = useState(false);

  // UNNECESSARY: ObjectA uses coded idle (not VRMA idle), so no need to wait for idle to finish
  // Kept for backwards compatibility in case we switch back to VRMA idle
  const idleReadyResolve = useRef<(() => void) | null>(null);
  const animationFinishedResolve = useRef<(() => void) | null>(null);

  const onIdleReady = useCallback(() => {
    idleReadyResolve.current?.();
    idleReadyResolve.current = null;
  }, []);

  const onAnimationFinished = useCallback(() => {
    animationFinishedResolve.current?.();
    animationFinishedResolve.current = null;
  }, []);

  const playDialogue = useCallback(async () => {
    if (isPlaying || preparingDialogue) return;

    setPreparingDialogue(true);

    // UNNECESSARY: Wait for idle animation to finish before starting dialogue
    // ObjectA uses coded idle (not VRMA idle), so this resolves immediately
    // Kept for backwards compatibility in case we switch back to VRMA idle
    await new Promise<void>((resolve) => {
      idleReadyResolve.current = resolve;
    });

    setPreparingDialogue(false);
    setIsPlaying(true);

    for (const line of DIALOGUE) {
      if (line.dramaticPause) {
        await new Promise((r) => setTimeout(r, 500));
      }

      setCurrentSpeaker(line.speaker as "A" | "B");
      setCurrentText(line.text);
      setCurrentAnimation(line.animation);

      let animationFinished = false;

      await Promise.race([
        new Promise<void>((resolve) => {
          animationFinishedResolve.current = () => {
            animationFinished = true;
            resolve();
          };
        }),
        new Promise<void>((resolve) => setTimeout(resolve, 2500)),
      ]);

      setCurrentSpeaker(null);
      setCurrentText("");
      setCurrentAnimation("");

      // If animation was cut off by timeout, wait for natural fade-out
      // Otherwise, shorter pause between dialogues
      const pauseDuration = animationFinished ? 500 : 1000;
      await new Promise((r) => setTimeout(r, pauseDuration));
    }

    setIsPlaying(false);
  }, [isPlaying, preparingDialogue]);

  return (
    <div className="w-screen h-screen" style={{ background: SCENE.background }}>
      <button
        onClick={playDialogue}
        disabled={isPlaying || preparingDialogue}
        className={`absolute top-5 left-1/2 -translate-x-1/2 z-10 px-6 py-3 rounded-lg text-white ${
          isPlaying || preparingDialogue ? "bg-gray-500" : "bg-indigo-600"
        }`}
      >
        {preparingDialogue
          ? "Preparing..."
          : isPlaying
            ? "Playing..."
            : "Start Dialogue"}
      </button>

      <Canvas camera={SCENE.camera}>
        <ambientLight intensity={SCENE.lights.ambient} />
        <directionalLight
          position={[10, 10, 5]}
          intensity={SCENE.lights.directional}
        />
        <pointLight position={[-10, -10, -5]} intensity={SCENE.lights.point} />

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
          animation={currentSpeaker === "B" ? currentAnimation : ""}
          onAnimationFinished={onAnimationFinished}
        />

        <OrbitControls enableDamping dampingFactor={0.05} />
      </Canvas>
    </div>
  );
}
