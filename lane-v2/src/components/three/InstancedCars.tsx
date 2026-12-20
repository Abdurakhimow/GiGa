"use client";
// Instanced passenger cars (terminal yard + oncoming traffic). One InstancedMesh per material per car kind.
import { useGLTF } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { asset } from "@/lib/config";
import { bakeGeometry, getMaterial, materialNameOf } from "./materials";

export const CARS_URL = asset("/models/cars.glb");
export type CarKind = "sedan" | "suv" | "coupe";

export interface CarPlacement {
  x: number;
  z: number;
  rotY: number;
  color: THREE.ColorRepresentation;
}

/** Baked (float, transform-applied) geometry of each part of a car kind. */
export function useCarParts(kind: CarKind) {
  const { scene } = useGLTF(CARS_URL);
  return useMemo(() => {
    const root = scene.getObjectByName(`car_${kind}`);
    if (!root) return [];
    root.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const parts: { name: string; geometry: THREE.BufferGeometry }[] = [];
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const m = new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld);
      parts.push({ name: materialNameOf(mesh), geometry: bakeGeometry(mesh.geometry, m) });
    });
    return parts;
  }, [scene, kind]);
}

interface Props {
  kind: CarKind;
  placements: CarPlacement[];
  variant?: "default" | "parked";
  /** Optional ref receiving the instanced meshes (for per-frame updates). */
  meshesRef?: React.MutableRefObject<THREE.InstancedMesh[]>;
}

export function InstancedCars({ kind, placements, variant = "parked", meshesRef }: Props) {
  const parts = useCarParts(kind);
  const refs = useRef<THREE.InstancedMesh[]>([]);

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    refs.current.forEach((m, pi) => {
      if (!m) return;
      placements.forEach((p, i) => {
        o.position.set(p.x, 0, p.z);
        o.rotation.set(0, p.rotY, 0);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        if (parts[pi]?.name === "car_paint") m.setColorAt(i, c.set(p.color));
      });
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    });
    if (meshesRef) meshesRef.current = refs.current.filter(Boolean);
  }, [parts, placements, meshesRef]);

  return (
    <group>
      {parts.map((p, i) => (
        <instancedMesh
          key={p.name + i}
          ref={(m) => {
            if (m) refs.current[i] = m;
          }}
          args={[p.geometry, getMaterial(p.name, variant), placements.length]}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}

useGLTF.preload(CARS_URL);
