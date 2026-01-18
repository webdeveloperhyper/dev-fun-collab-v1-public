"use client";

import { useState, useCallback } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { ObjectA } from "./objects/ObjectA";
import { ObjectB } from "./objects/ObjectB";

// Scene constants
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

// Dialogue script - add more lines here
const DIALOGUE = [
  { speaker: "A", text: "Hello!" },
  { speaker: "B", text: "Hello!" },
  { speaker: "A", text: "Goodbye!" },
  { speaker: "B", text: "Goodbye!" },
];

export function Scene() {
  const [currentSpeaker, setCurrentSpeaker] = useState<"A" | "B" | null>(null);
  const [currentText, setCurrentText] = useState<string>("");
  const [isPlaying, setIsPlaying] = useState(false);

  const playDialogue = useCallback(async () => {
    if (isPlaying) return;
    setIsPlaying(true);

    for (const line of DIALOGUE) {
      setCurrentSpeaker(line.speaker as "A" | "B");
      setCurrentText(line.text);

      // Wait for speech duration
      await new Promise((resolve) => setTimeout(resolve, 2000));

      setCurrentSpeaker(null);
      setCurrentText("");

      // Pause between speakers
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    setIsPlaying(false);
  }, [isPlaying]);

  return (
    <div className="w-screen h-screen" style={{ background: SCENE.background }}>
      {/* Start button */}
      <button
        onClick={playDialogue}
        disabled={isPlaying}
        className={`absolute top-5 left-1/2 -translate-x-1/2 z-10 px-6 py-3 text-base text-white rounded-lg ${
          isPlaying ? "bg-gray-500 cursor-not-allowed" : "bg-indigo-600 cursor-pointer"
        }`}
      >
        {isPlaying ? "Playing..." : "Start Dialogue"}
      </button>

      <Canvas camera={{ position: SCENE.camera.position, fov: SCENE.camera.fov }}>
        {/* Lighting */}
        <ambientLight intensity={SCENE.lights.ambient} />
        <directionalLight position={[10, 10, 5]} intensity={SCENE.lights.directional} />
        <pointLight position={[-10, -10, -5]} intensity={SCENE.lights.point} />

        {/* Objects */}
        <ObjectA isSpeaking={currentSpeaker === "A"} isListening={currentSpeaker === "B"} text={currentText} />
        <ObjectB isSpeaking={currentSpeaker === "B"} text={currentText} />

        {/* Controls */}
        <OrbitControls enableDamping dampingFactor={0.05} />
      </Canvas>
    </div>
  );
}
