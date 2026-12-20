"use client";
// Scene 06 (technology) + scene 03 (selection): ground ring, corner brackets, projected route and
// 3D-anchored notes on what is recorded along a shipment. Flat cobalt linework over the daylight scene.
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { frame } from "./frame";
import { useHtmlPortal } from "./useHtmlPortal";
import { runtime, useSite } from "@/lib/store";

const ringFrag = /* glsl */ `
uniform float uVis, uDash; uniform vec3 uColor;
varying vec2 vUv;
void main(){
  vec2 p = vUv - 0.5;
  float a = atan(p.y, p.x) / 6.28318 + 0.5;
  float dash = step(0.5, fract(a * uDash));
  gl_FragColor = vec4(uColor, (0.25 + dash * 0.6) * uVis);
  #include <colorspace_fragment>
}`;
const passVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;

const pathFrag = /* glsl */ `
uniform float uVis, uOffset; uniform vec3 uColor; varying vec2 vUv;
void main(){
  float across = abs(vUv.x - 0.5) * 2.0;
  float along = vUv.y;                       // 0 at the truck, 1 far ahead
  float chev = fract(along * 26.0 + uOffset * 0.08 - abs(vUv.x - 0.5) * 1.6);
  float c = smoothstep(0.0, 0.06, chev) * (1.0 - smoothstep(0.14, 0.2, chev));
  float edge = smoothstep(0.86, 0.93, across) * (1.0 - smoothstep(0.96, 1.0, across));
  float fade = smoothstep(0.0, 0.05, along) * (1.0 - smoothstep(0.55, 1.0, along));
  gl_FragColor = vec4(uColor, (c * 0.55 + edge * 0.7) * fade * uVis);
  #include <colorspace_fragment>
}`;

const COBALT = new THREE.Color("#1e6bff");

function overlay(fragmentShader: string, uniforms: Record<string, { value: unknown }>) {
  return new THREE.ShaderMaterial({
    vertexShader: passVert,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

/** Corner brackets around a truck-sized bounding box. */
function bracketGeometry() {
  const x = 1.75;
  const y0 = 0.05;
  const y1 = 4.35;
  const z0 = -12.4;
  const z1 = 12.8;
  const L = 1.4;
  const t = 0.06;
  const parts: THREE.BufferGeometry[] = [];
  for (const sx of [-1, 1])
    for (const sy of [0, 1])
      for (const sz of [0, 1]) {
        const cx = sx * x;
        const cy = sy ? y1 : y0;
        const cz = sz ? z1 : z0;
        const dx = new THREE.BoxGeometry(L * 0.6, t, t);
        dx.translate(cx - (sx * L * 0.6) / 2, cy, cz);
        const dy = new THREE.BoxGeometry(t, L * 0.7, t);
        dy.translate(cx, cy + (sy ? -1 : 1) * (L * 0.7) / 2, cz);
        const dz = new THREE.BoxGeometry(t, t, L);
        dz.translate(cx, cy, cz + (sz ? -1 : 1) * (L / 2));
        parts.push(dx.toNonIndexed(), dy.toNonIndexed(), dz.toNonIndexed());
      }
  return mergeGeometries(parts);
}

export function TechHud() {
  const portal = useHtmlPortal();
  const root = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const brackets = useRef<THREE.Mesh>(null);
  const path = useRef<THREE.Mesh>(null);
  const select = useRef<THREE.Mesh>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const labelGroup = useRef<THREE.Group>(null);

  const mats = useMemo(
    () => ({
      ring: overlay(ringFrag, { uVis: { value: 0 }, uDash: { value: 64 }, uColor: { value: COBALT } }),
      select: overlay(ringFrag, { uVis: { value: 0 }, uDash: { value: 48 }, uColor: { value: COBALT } }),
      path: overlay(pathFrag, { uVis: { value: 0 }, uOffset: { value: 0 }, uColor: { value: COBALT } }),
      bracket: new THREE.MeshBasicMaterial({ color: COBALT, transparent: true, toneMapped: false }),
    }),
    [],
  );
  const geos = useMemo(() => {
    const ring = new THREE.RingGeometry(13.7, 13.85, 160, 1);
    ring.rotateX(-Math.PI / 2);
    const sel = new THREE.RingGeometry(13.7, 13.9, 160, 1);
    sel.rotateX(-Math.PI / 2);
    const p = new THREE.PlaneGeometry(3.2, 140);
    p.rotateX(-Math.PI / 2);
    p.translate(0, 0.06, -70 - 12);
    // uv.y: 0 near the truck, 1 far ahead (plane uv.y increases toward -Z after rotation)
    return { ring, sel, path: p, brackets: bracketGeometry() };
  }, []);

  useFrame(() => {
    const w = frame.params.hud;
    const visible = w > 0.01;
    if (root.current) root.current.visible = visible || frame.weights[2] > 0.01;
    const fx = frame.focus.x;
    const fz = frame.focus.z;
    const primaryKey = useSite.getState().vehicle;
    const pt = frame.trucks[primaryKey];

    if (ring.current) {
      ring.current.visible = visible;
      ring.current.position.set(pt.x, 0.05, pt.z + 0.2);
      mats.ring.uniforms.uVis.value = w;
    }
    if (brackets.current) {
      brackets.current.visible = visible;
      brackets.current.position.set(pt.x, 0, pt.z);
      brackets.current.rotation.y = pt.yaw;
      mats.bracket.opacity = w;
    }
    if (path.current) {
      path.current.visible = visible;
      path.current.position.set(fx, 0, fz);
      mats.path.uniforms.uVis.value = w;
      mats.path.uniforms.uOffset.value = frame.offset;
    }
    // Selection ring in the convoy scene (hovered or selected truck).
    if (select.current) {
      const wsel = frame.weights[2];
      const sel = runtime.hover ?? useSite.getState().fleetSelected;
      const st = frame.trucks[sel];
      select.current.visible = wsel > 0.01 && st.visible;
      select.current.position.set(st.x, 0.06, st.z + 0.2);
      mats.select.uniforms.uVis.value = THREE.MathUtils.smoothstep(wsel, 0.4, 1);
    }
    // Notes follow the primary truck.
    if (labelGroup.current) labelGroup.current.position.set(pt.x, 0, pt.z);
    const lv = THREE.MathUtils.smoothstep(w, 0.6, 1);
    labelRefs.current.forEach((el) => {
      if (el) el.style.opacity = String(lv);
    });
  });

  const label = (i: number, k: string, v: React.ReactNode) => (
    <div
      ref={(el) => {
        labelRefs.current[i] = el;
      }}
      className="hud-label"
      style={{ opacity: 0 }}
    >
      <span className="hud-k">{k}</span>
      <span className="hud-v">{v}</span>
    </div>
  );

  return (
    <group ref={root} visible={false}>
      <mesh ref={ring} geometry={geos.ring} material={mats.ring} renderOrder={5} />
      <mesh ref={select} geometry={geos.sel} material={mats.select} renderOrder={5} />
      <mesh ref={brackets} geometry={geos.brackets} material={mats.bracket} renderOrder={5} />
      <mesh ref={path} geometry={geos.path} material={mats.path} renderOrder={4} />
      <group ref={labelGroup}>
        <Html portal={portal} position={[0, 5.6, -9.5]} center zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
          {label(0, "Order number", "Tracked on the Veron site")}
        </Html>
        <Html portal={portal} position={[3.6, 4.6, 7]} center zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
          {label(1, "At pickup", "Condition noted with the driver")}
        </Html>
        <Html portal={portal} position={[0, 0.5, -46]} center zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
          {label(2, "At delivery", "Checked against the pickup notes")}
        </Html>
      </group>
    </group>
  );
}
