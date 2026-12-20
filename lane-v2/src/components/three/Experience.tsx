"use client";
// The single persistent WebGL canvas. Mounted once for the whole site and never re-created:
// sections only change scene state through the shared scroll coordinate.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { EffectComposer, Bloom, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode, type BloomEffect } from "postprocessing";
import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Director } from "./Director";
import { CameraRig } from "./CameraRig";
import { Sky } from "./Sky";
import { Road } from "./Road";
import { Truck } from "./Truck";
import { NetworkMap } from "./NetworkMap";
import { Terminal } from "./Terminal";
import { TechHud } from "./TechHud";
import { Traffic } from "./Traffic";
import { frame } from "./frame";
import { SCENES } from "@/lib/scenes";
import { useSite, type Quality } from "@/lib/store";

function ReadySignal() {
  const frames = useRef(0);
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    frames.current++;
    if (frames.current > 3) {
      done.current = true;
      useSite.getState().setReady();
    }
  });
  return null;
}

/** Compile all materials up-front so the first scroll into a new scene doesn't hitch. */
function Precompile() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        gl.compile(scene, camera);
      } catch {
        /* non-fatal */
      }
    });
    return () => cancelAnimationFrame(id);
  }, [gl, scene, camera]);
  return null;
}

/** Studio-daylight reflections: a pale grey surround with soft overhead and horizon strips. */
function Lighting() {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={0.8}>
      <color attach="background" args={["#a7afb8"]} />
      <Lightformer form="rect" intensity={2.4} color="#ffffff" scale={[40, 6]} position={[0, 16, 0]} rotation-x={Math.PI / 2} />
      <Lightformer form="rect" intensity={1.2} color="#e8eef6" scale={[60, 3]} position={[-24, 4, 0]} rotation-y={Math.PI / 2} />
      <Lightformer form="rect" intensity={1.0} color="#eef2f6" scale={[60, 2.4]} position={[24, 6, 0]} rotation-y={-Math.PI / 2} />
      <Lightformer form="rect" intensity={1.4} color="#fff3e4" scale={[14, 3]} position={[0, 3, -30]} />
      <Lightformer form="rect" intensity={0.6} color="#5a6470" scale={[80, 20]} position={[0, -6, 0]} rotation-x={-Math.PI / 2} />
    </Environment>
  );
}

/** Bloom only matters for the night map (its dots are HDR); in daylight it stays almost off. */
function Effects({ quality }: { quality: Quality }) {
  const bloom = useRef<BloomEffect>(null);
  useFrame(() => {
    if (bloom.current) bloom.current.intensity = 0.12 + frame.params.map * 0.75;
  });
  if (quality === "low") return null;
  const high = quality === "high";
  return (
    <EffectComposer multisampling={high ? 4 : 0} enableNormalPass={false}>
      <Bloom ref={bloom} mipmapBlur intensity={0.12} luminanceThreshold={1.0} luminanceSmoothing={0.2} radius={0.72} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  );
}

function World() {
  return (
    <>
      <Director />
      <CameraRig />
      <Sky />
      <Lighting />
      <Road />
      <Suspense fallback={null}>
        <Truck id="open" kind="open" />
        <Truck id="enclosed" kind="enclosed" />
        <Truck id="open2" kind="open" />
        <Truck id="enclosed2" kind="enclosed" />
        <Traffic />
        <Terminal />
        <NetworkMap />
        <TechHud />
        <ReadySignal />
        <Precompile />
      </Suspense>
    </>
  );
}

export default function Experience() {
  const quality = useSite((s) => s.quality);
  const isMobile = useSite((s) => s.isMobile);
  const setQuality = useSite((s) => s.setQuality);
  const [dpr, setDpr] = useState<number>(1);

  useEffect(() => {
    const max = isMobile ? 1.5 : quality === "high" ? 1.75 : quality === "medium" ? 1.25 : 1;
    setDpr(Math.min(window.devicePixelRatio || 1, max));
  }, [quality, isMobile]);

  return (
    <Canvas
      dpr={dpr}
      gl={{ antialias: isMobile, powerPreference: "high-performance", stencil: false, alpha: false }}
      camera={{ fov: 40, near: 0.5, far: 4000, position: [-26, 30, -70] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.setClearColor("#e9ecef");
      }}
      eventSource={typeof document !== "undefined" ? document.body : undefined}
      eventPrefix="client"
    >
      <PerformanceMonitor
        flipflops={2}
        onDecline={() => setQuality(useSite.getState().quality === "high" ? "medium" : "low")}
        onFallback={() => setQuality("low")}
      />
      <World />
      <Effects quality={quality} />
    </Canvas>
  );
}

// Debug handles for tuning in the browser console (read-only use in production).
if (typeof window !== "undefined") Object.assign(window, { __frame: frame, __SCENES: SCENES });
