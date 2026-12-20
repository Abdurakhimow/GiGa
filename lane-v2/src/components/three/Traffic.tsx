"use client";
// Oncoming traffic on the opposite carriageway: a handful of instanced cars with lights on.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { frame } from "./frame";
import { useCarParts } from "./InstancedCars";
import { getMaterial } from "./materials";

const LANES = [-13.6, -17.2, -20.8];
const COUNT = 9;
const SPAN = 620; // wrap length
const COLORS = ["#c7ccd3", "#16181c", "#7d1820", "#2b5fd9", "#e9ecf0", "#3b4048", "#9aa3ad", "#0f2a4d", "#d9cfbf"];

export function Traffic() {
  const parts = useCarParts("sedan");
  const refs = useRef<THREE.InstancedMesh[]>([]);
  const root = useRef<THREE.Group>(null);
  const cars = useMemo(
    () =>
      Array.from({ length: COUNT }, (_, i) => ({
        lane: LANES[i % LANES.length],
        z: -420 + (i / COUNT) * SPAN + (i % 2) * 23,
        speed: 25 + (i % 3) * 3.5, // own ground speed toward +Z (m/s)
        color: new THREE.Color(COLORS[i % COLORS.length]),
      })),
    [],
  );
  const o = useMemo(() => new THREE.Object3D(), []);
  const colored = useRef(false);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const vis = frame.params.road;
    if (root.current) root.current.visible = vis > 0.3;
    if (vis <= 0.3) return;
    for (const c of cars) {
      c.z += (c.speed + frame.speed) * dt;
      if (c.z > 200) c.z -= SPAN;
    }
    refs.current.forEach((m, pi) => {
      if (!m) return;
      cars.forEach((c, i) => {
        o.position.set(c.lane, 0, c.z);
        o.rotation.set(0, Math.PI, 0);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        if (!colored.current && parts[pi]?.name === "car_paint") m.setColorAt(i, c.color);
      });
      m.instanceMatrix.needsUpdate = true;
      if (!colored.current && m.instanceColor) m.instanceColor.needsUpdate = true;
    });
    if (refs.current.length) colored.current = true;
  });

  return (
    <group ref={root}>
      {parts.map((p, i) => (
        <instancedMesh
          key={p.name + i}
          ref={(m) => {
            if (m) refs.current[i] = m;
          }}
          args={[p.geometry, getMaterial(p.name), COUNT]}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}
