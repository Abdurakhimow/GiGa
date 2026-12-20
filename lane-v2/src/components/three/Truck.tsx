"use client";
// One car-carrier truck. Loads the GLB, applies final materials, spins wheels, articulates the trailer,
// draws a soft contact shadow, and handles selection in the convoy scene.
import { useGLTF } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { frame, type TruckKey } from "./frame";
import { getMaterial, materialNameOf } from "./materials";
import { asset } from "@/lib/config";
import { runtime, useSite } from "@/lib/store";
import type { VehicleId } from "@/lib/content";

export const TRUCK_URL: Record<VehicleId, string> = {
  open: asset("/models/open-truck.glb"),
  enclosed: asset("/models/enclosed-truck.glb"),
};

let shadowTex: THREE.CanvasTexture | null = null;
function contactShadowTexture() {
  if (shadowTex) return shadowTex;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const g = c.getContext("2d")!;
  const img = g.createImageData(64, 256);
  const ss = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 64; x++) {
      const dx = Math.abs(x - 31.5) / 32;
      const dy = Math.abs(y - 127.5) / 128;
      const a = (1 - ss(0.45, 1, dx)) * (1 - ss(0.82, 1, dy));
      img.data[(y * 64 + x) * 4 + 3] = Math.round(a * 235);
    }
  }
  g.putImageData(img, 0, 0);
  shadowTex = new THREE.CanvasTexture(c);
  return shadowTex;
}

interface Props {
  id: TruckKey;
  kind: VehicleId;
}

export function Truck({ id, kind }: Props) {
  const { scene } = useGLTF(TRUCK_URL[kind]);
  const group = useRef<THREE.Group>(null);

  const rig = useMemo(() => {
    const root = scene.clone(true);
    const wheels: THREE.Object3D[] = [];
    let trailer: THREE.Object3D | null = null;
    root.traverse((o) => {
      if (o.name.startsWith("wheel_")) wheels.push(o);
      if (o.name === "trailer") trailer = o;
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        const name = o.name.startsWith("brand_panel") ? "brand" : materialNameOf(mesh);
        mesh.material = getMaterial(name);
        mesh.frustumCulled = true;
      }
    });
    return { root, wheels, trailer: trailer as THREE.Object3D | null };
  }, [scene]);

  const selectable = id === "open" || id === "enclosed";
  const overUi = (e: ThreeEvent<PointerEvent | MouseEvent>) =>
    !!(e.nativeEvent.target as HTMLElement | null)?.closest?.("a,button,input,textarea,select,label,[data-ui]");
  const onOver = (e: ThreeEvent<PointerEvent>) => {
    if (!selectable || frame.weights[2] < 0.5 || overUi(e)) return;
    e.stopPropagation();
    runtime.hover = id as VehicleId;
    document.body.style.cursor = "pointer";
  };
  const onOut = () => {
    if (!selectable) return;
    if (runtime.hover === id) runtime.hover = null;
    document.body.style.cursor = "";
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (!selectable || frame.weights[2] < 0.5 || overUi(e)) return;
    e.stopPropagation();
    useSite.getState().setFleetSelected(id as VehicleId);
  };

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const s = frame.trucks[id];
    g.visible = s.visible;
    if (!s.visible) return;
    g.position.set(s.x, 0, s.z);
    g.rotation.y = s.yaw;
    for (const w of rig.wheels) w.rotation.x = -s.spin;
    if (rig.trailer) rig.trailer.rotation.y = s.trailerYaw - s.yaw;
  });

  return (
    <group ref={group} onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
      <primitive object={rig.root} />
      {/* soft contact shadow */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0.2]} renderOrder={1}>
        <planeGeometry args={[3.8, 27]} />
        <meshBasicMaterial map={contactShadowTexture()} transparent depthWrite={false} opacity={0.62} color="#05080d" />
      </mesh>
    </group>
  );
}

useGLTF.preload(TRUCK_URL.open);
useGLTF.preload(TRUCK_URL.enclosed);
