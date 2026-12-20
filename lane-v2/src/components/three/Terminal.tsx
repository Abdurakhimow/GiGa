"use client";
// Scene 05: a modern vehicle terminal in daylight: warehouse with loading docks, yard of parked cars, light masts.
// Illustrative visualisation (not a depiction of a specific company facility), so it carries no branding.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { frame } from "./frame";
import { skyState } from "./Sky";
import { InstancedCars, type CarPlacement, type CarKind } from "./InstancedCars";
import { useSite } from "@/lib/store";

const BUILDING = { x0: -46, x1: 46, z0: 17, z1: 48, h: 13 };
const MASTS: [number, number][] = [
  [-36, -2],
  [26, -18],
  [-26, -52],
  [26, -52],
  [52, -10],
  [-52, -10],
];
const COLORS = ["#f2f4f7", "#16181c", "#9aa3ad", "#7d1820", "#2b5fd9", "#3b4048", "#d9cfbf", "#c7ccd3", "#0f2a4d"];

const padFrag = /* glsl */ `
uniform float uVis, uFogDensity; uniform vec3 uFogColor;
varying vec3 vWorld;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
float band(float x, float c, float w){ float aa = fwidth(x)*1.2; return 1.0 - smoothstep(w*0.5, w*0.5+aa, abs(x-c)); }
void main(){
  vec2 p = vWorld.xz;
  vec3 base = vec3(0.4, 0.41, 0.42) * (0.88 + noise(p * 1.7) * 0.08 + noise(p * 0.08) * 0.1);
  // expansion joints (concrete slabs)
  vec2 j = abs(fract(p / 6.0) - 0.5);
  base *= 1.0 - (step(0.493, j.x) + step(0.493, j.y)) * 0.22;
  // parking bays: lines every 3.2 m in the yard areas
  float yardR = step(16.0, p.x) * step(p.x, 62.0) * step(-46.0, p.y) * step(p.y, 12.0);
  float yardL = step(-62.0, p.x) * step(p.x, -16.0) * step(-46.0, p.y) * step(p.y, 12.0);
  float rows = step(abs(fract((p.y + 46.0) / 11.6) - 0.5), 0.29);
  float bay = band(fract((p.x + 0.0) / 3.2), 0.0, 0.03) + band(fract(p.x / 3.2), 1.0, 0.03);
  float lines = bay * rows * (yardR + yardL);
  // dock guidance lines behind each truck bay
  float dock = step(-1.0, p.y) * step(p.y, 16.0) * step(abs(p.x), 16.0);
  lines += dock * (band(p.x, -4.8, 0.14) + band(p.x, 4.8, 0.14) + band(p.x, -14.4, 0.14) + band(p.x, 14.4, 0.14));
  // yellow drive aisle edge
  float aisle = band(p.y, -1.5, 0.18) * step(abs(p.x), 60.0);
  // shade under the dock canopy
  float shade = 1.0 - 0.35 * smoothstep(12.0, 14.0, p.y) * step(p.y, 17.0) * step(abs(p.x), 23.0);
  vec3 col = base * shade;
  col = mix(col, vec3(0.86), clamp(lines, 0.0, 1.0) * 0.85);
  col = mix(col, vec3(0.82, 0.56, 0.1), aisle * 0.9);
  float edge = smoothstep(80.0, 70.0, max(abs(p.x), abs(p.y + 10.0)));
  float dist = length(vWorld - cameraPosition);
  float f = 1.0 - exp(-pow(uFogDensity * dist, 2.0));
  col = mix(col, uFogColor, f);
  gl_FragColor = vec4(col, uVis * edge);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function Pad() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec3 vWorld; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vWorld = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
        fragmentShader: padFrag,
        uniforms: {
          uVis: { value: 0 },
          uFogDensity: { value: 0.006 },
          uFogColor: { value: new THREE.Color() },
        },
      }),
    [],
  );
  useFrame(() => {
    mat.uniforms.uVis.value = frame.params.terminal;
    mat.uniforms.uFogDensity.value = frame.params.fog;
    mat.uniforms.uFogColor.value.copy(skyState.fog);
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, -10]} material={mat} renderOrder={0}>
      <planeGeometry args={[170, 150]} />
    </mesh>
  );
}

function Building() {
  const { shell, fins, doors, doorLights, strip, glazing, canopy, masts, mastHeads } = useMemo(() => {
    const { x0, x1, z0, z1, h } = BUILDING;
    const w = x1 - x0;
    const d = z1 - z0;
    const shell = new THREE.BoxGeometry(w, h, d);
    shell.translate((x0 + x1) / 2, h / 2, (z0 + z1) / 2);
    const finList: THREE.BufferGeometry[] = [];
    for (let x = x0 + 1; x <= x1 - 1; x += 2.4) {
      const f = new THREE.BoxGeometry(0.22, h - 3.6, 0.5);
      f.translate(x, 3.6 + (h - 3.6) / 2, z0 - 0.25);
      finList.push(f.toNonIndexed());
    }
    const fins = mergeGeometries(finList);
    const doorList: THREE.BufferGeometry[] = [];
    const lightList: THREE.BufferGeometry[] = [];
    for (let i = -4; i <= 4; i++) {
      const x = i * 4.8;
      const dg = new THREE.BoxGeometry(3.4, 3.4, 0.3);
      dg.translate(x, 1.7 + 0.2, z0 - 0.1);
      doorList.push(dg.toNonIndexed());
      const lg = new THREE.BoxGeometry(3.4, 0.1, 0.1);
      lg.translate(x, 3.75, z0 - 0.3);
      lightList.push(lg.toNonIndexed());
      // dock bumpers
      for (const s of [-1, 1]) {
        const b = new THREE.BoxGeometry(0.3, 0.5, 0.35);
        b.translate(x + s * 1.9, 1.1, z0 - 0.3);
        doorList.push(b.toNonIndexed());
      }
    }
    const doors = mergeGeometries(doorList);
    const doorLights = mergeGeometries(lightList);
    const strip = new THREE.BoxGeometry(w, 0.5, 0.08);
    strip.translate((x0 + x1) / 2, h - 0.6, z0 - 0.56);
    // office glazing band (lit interior) between the fins
    const glazing = new THREE.BoxGeometry(w - 2, 1.5, 0.06);
    glazing.translate((x0 + x1) / 2, 6.6, z0 - 0.04);
    const canopy = new THREE.BoxGeometry(46, 0.35, 6);
    canopy.translate(0, 4.8, z0 - 3);
    const mastList: THREE.BufferGeometry[] = [];
    const headList: THREE.BufferGeometry[] = [];
    for (const [x, z] of MASTS) {
      const m = new THREE.CylinderGeometry(0.16, 0.26, 18, 8);
      m.translate(x, 9, z);
      mastList.push(m.toNonIndexed());
      const hd = new THREE.BoxGeometry(2.6, 0.3, 1.0);
      hd.translate(x, 18.1, z);
      headList.push(hd.toNonIndexed());
    }
    return {
      shell,
      fins,
      doors,
      doorLights,
      strip,
      glazing,
      canopy,
      masts: mergeGeometries(mastList),
      mastHeads: mergeGeometries(headList),
    };
  }, []);

  const mats = useMemo(
    () => ({
      shell: new THREE.MeshStandardMaterial({ color: "#c9ced4", metalness: 0.25, roughness: 0.62 }),
      fin: new THREE.MeshStandardMaterial({ color: "#a3aab3", metalness: 0.45, roughness: 0.45 }),
      glass: new THREE.MeshStandardMaterial({ color: "#3a4655", metalness: 0.6, roughness: 0.15 }),
      door: new THREE.MeshStandardMaterial({ color: "#59616b", metalness: 0.35, roughness: 0.6 }),
      warm: new THREE.MeshStandardMaterial({ color: "#2c3239", metalness: 0.3, roughness: 0.6 }),
      band: new THREE.MeshStandardMaterial({ color: "#4b535d", metalness: 0.4, roughness: 0.5 }),
      canopy: new THREE.MeshStandardMaterial({ color: "#7b838d", metalness: 0.5, roughness: 0.45 }),
      mast: new THREE.MeshStandardMaterial({ color: "#9aa1a9", metalness: 0.6, roughness: 0.42 }),
      head: new THREE.MeshStandardMaterial({ color: "#5b626b", metalness: 0.4, roughness: 0.5 }),
    }),
    [],
  );

  return (
    <group>
      <mesh geometry={shell} material={mats.shell} />
      <mesh geometry={fins} material={mats.fin} />
      <mesh geometry={doors} material={mats.door} />
      <mesh geometry={doorLights} material={mats.warm} />
      <mesh geometry={strip} material={mats.band} />
      <mesh geometry={glazing} material={mats.glass} />
      <mesh geometry={canopy} material={mats.canopy} />
      <mesh geometry={masts} material={mats.mast} />
      <mesh geometry={mastHeads} material={mats.head} />
    </group>
  );
}

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function Yard() {
  const isMobile = useSite((s) => s.isMobile);
  const groups = useMemo(() => {
    const r = rng(7);
    const out: Record<CarKind, CarPlacement[]> = { sedan: [], suv: [], coupe: [] };
    const kinds: CarKind[] = ["sedan", "suv", "sedan", "coupe"];
    const areas = [
      { x0: 17.6, x1: 61 },
      { x0: -61, x1: -17.6 },
    ];
    for (const a of areas) {
      for (let row = 0; row < 5; row++) {
        const zc = -46 + row * 11.6 + 5.8;
        for (let x = a.x0; x < a.x1; x += 3.2) {
          if (r() < 0.16) continue;
          if (isMobile && r() < 0.5) continue;
          const k = kinds[Math.floor(r() * kinds.length)];
          const facing = row % 2 === 0 ? 0 : Math.PI;
          out[k].push({ x: x + 1.6, z: zc + (facing ? 2.6 : -2.6), rotY: facing + (r() - 0.5) * 0.04, color: COLORS[Math.floor(r() * COLORS.length)] });
        }
      }
    }
    // cars being unloaded behind the docked trucks
    out.sedan.push({ x: -3.2, z: 15.4, rotY: Math.PI / 2, color: "#c7ccd3" });
    out.coupe.push({ x: 6.6, z: 15.6, rotY: -Math.PI / 2 + 0.1, color: "#7d1820" });
    out.suv.push({ x: -13.4, z: 15.2, rotY: Math.PI / 2 - 0.08, color: "#16181c" });
    return out;
  }, [isMobile]);

  return (
    <group>
      <InstancedCars kind="sedan" placements={groups.sedan} />
      <InstancedCars kind="suv" placements={groups.suv} />
      <InstancedCars kind="coupe" placements={groups.coupe} />
    </group>
  );
}

export function Terminal() {
  const root = useRef<THREE.Group>(null);
  const structure = useRef<THREE.Group>(null);
  const yard = useRef<THREE.Group>(null);
  useFrame(() => {
    const w = frame.params.terminal;
    if (root.current) root.current.visible = w > 0.002;
    const k = THREE.MathUtils.smootherstep(w, 0.15, 1);
    if (structure.current) structure.current.scale.y = Math.max(0.001, k);
    if (yard.current) yard.current.scale.setScalar(Math.max(0.001, THREE.MathUtils.smootherstep(w, 0.35, 1)));
  });
  return (
    <group ref={root} visible={false}>
      <Pad />
      <group ref={structure}>
        <Building />
      </group>
      <group ref={yard}>
        <Yard />
      </group>
    </group>
  );
}
