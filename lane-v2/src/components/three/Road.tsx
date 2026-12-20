"use client";
// The interstate: one procedural ground shader (asphalt, markings, lamp + headlight pools, radial
// "transform" into a grid floor), plus instanced street furniture that scrolls with the world offset.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { frame, TRUCK_KEYS } from "./frame";
import { skyState } from "./Sky";

const LAMP_SPACING = 48;
const ROAD_LEN = 760;
const ROAD_Z0 = -500; // far end
/** Lamps sit at road-space multiples of the spacing (matches the light pools in the ground shader). */
const lampZ = (i: number) => (i - 9) * LAMP_SPACING;

const groundVert = /* glsl */ `
varying vec3 vWorld;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const groundFrag = /* glsl */ `
uniform float uOffset, uReveal, uVis, uDawn, uFogDensity, uLampSpacing, uTime, uGrid;
uniform vec3 uFogColor;
uniform vec4 uTrucks[4];   // x, front z, intensity, rear z
varying vec3 vWorld;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
}
float band(float x, float c, float w){
  float aa = fwidth(x) * 1.2;
  return 1.0 - smoothstep(w * 0.5, w * 0.5 + aa, abs(x - c));
}

void main(){
  float x = vWorld.x;
  float zr = vWorld.z - uOffset;            // road-space coordinate (scrolls with the trucks' motion)
  float ourPaved = step(-7.6, x) * step(x, 8.0);
  float ourLanes = step(-5.4, x) * step(x, 5.4);
  float median   = step(-9.6, x) * step(x, -7.6);
  float oppPaved = step(-25.0, x) * step(x, -9.6);
  float paved = max(ourPaved, oppPaved);

  // --- surfaces ---
  float n1 = noise(vec2(x * 2.7, zr * 2.7));
  float n2 = noise(vec2(x * 0.35, zr * 0.12));
  vec3 asphalt = vec3(0.050, 0.054, 0.062) * (0.82 + n1 * 0.22 + n2 * 0.18);
  float lanePos = fract((x + 5.4) / 3.6);
  float tracks = (band(lanePos, 0.27, 0.14) + band(lanePos, 0.73, 0.14)) * ourLanes;
  asphalt *= 1.0 - tracks * 0.14;
  vec3 terrain = vec3(0.016, 0.02, 0.022) * (0.6 + noise(vec2(x * 0.12, zr * 0.12)) * 0.8);
  vec3 concrete = vec3(0.085, 0.09, 0.098);
  vec3 base = mix(terrain, asphalt, paved);
  base = mix(base, concrete, median);

  // --- markings (US layout: yellow left edge, white right edge, 10 ft dash / 30 ft gap) ---
  float dash = step(fract(zr / 12.2), 0.25);
  float white = band(x, 5.25, 0.15) + (band(x, -1.8, 0.13) + band(x, 1.8, 0.13)) * dash
              + band(x, -22.45, 0.15) + (band(x, -15.4, 0.13) + band(x, -19.0, 0.13)) * dash;
  float yellow = band(x, -5.25, 0.15) + band(x, -11.75, 0.15);
  float reveal = 1.0 - smoothstep(uReveal * 440.0 - 40.0, uReveal * 440.0, abs(vWorld.z));

  // --- lighting ---
  float amb = 0.32 + uDawn * 0.85;
  float lz = (fract(zr / uLampSpacing + 0.5) - 0.5) * uLampSpacing;
  float pool = 0.0;
  vec2 d1 = vec2(x + 4.4, lz); pool += exp(-dot(d1, d1) / 64.0);
  vec2 d2 = vec2(x + 12.8, lz); pool += exp(-dot(d2, d2) / 64.0);
  pool *= reveal;

  float head = 0.0; float tail = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 tr = uTrucks[i];
    float ahead = tr.y - vWorld.z;
    float lat = x - tr.x;
    float w = 1.0 + max(ahead, 0.0) * 0.15;
    head += smoothstep(0.0, 3.0, ahead) * exp(-max(ahead, 0.0) / 24.0) * exp(-lat * lat / (2.0 * w * w)) * tr.z;
    float behind = vWorld.z - tr.w;
    tail += smoothstep(0.0, 0.6, behind) * exp(-max(behind, 0.0) / 2.6) * exp(-lat * lat / 2.2) * tr.z;
  }
  vec3 lampCol = vec3(1.0, 0.84, 0.64);
  vec3 headCol = vec3(1.0, 0.94, 0.84);
  vec3 lit = base * (amb + lampCol * pool * 2.4 + headCol * head * 3.4) + vec3(0.5, 0.02, 0.01) * tail * 0.18;

  float mk = clamp(white + yellow, 0.0, 1.0) * reveal * paved;
  vec3 paint = mix(vec3(0.82), vec3(0.85, 0.6, 0.14), clamp(yellow, 0.0, 1.0));
  vec3 markLit = paint * (amb * 0.55 + pool * 1.9 + head * 4.0 + 0.09);
  vec3 road = mix(lit, markLit, mk);

  // wet sheen: streaks of lamp reflection
  road += lampCol * pool * 0.03 * smoothstep(0.55, 0.9, n2) * paved;

  // --- technical grid floor revealed when the highway "transforms" ---
  vec2 gp = vWorld.xz / 8.0;
  vec2 gg = abs(fract(gp - 0.5) - 0.5) / fwidth(gp);
  float grid = 1.0 - min(min(gg.x, gg.y), 1.0);
  vec2 gp2 = vWorld.xz / 40.0;
  vec2 gg2 = abs(fract(gp2 - 0.5) - 0.5) / fwidth(gp2);
  float grid2 = 1.0 - min(min(gg2.x, gg2.y), 1.0);
  vec3 floorCol = vec3(0.010, 0.016, 0.028) + vec3(0.06, 0.15, 0.36) * (grid * 0.22 + grid2 * 0.35) * uGrid;

  float r = length(vWorld.xz);
  float th = mix(-40.0, 720.0, uVis) + (noise(vWorld.xz * 0.04) - 0.5) * 36.0;
  float roadMask = 1.0 - smoothstep(th - 4.0, th, r);
  float edge = (uVis > 0.002 && uVis < 0.998) ? exp(-abs(r - th) / 2.2) : 0.0;
  vec3 col = mix(floorCol, road, roadMask) + vec3(0.12, 0.36, 1.0) * edge * 1.6;

  // --- fog ---
  float dist = length(vWorld - cameraPosition);
  float f = 1.0 - exp(-pow(uFogDensity * dist, 2.0));
  col = mix(col, uFogColor, f);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function Ground() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: groundVert,
        fragmentShader: groundFrag,
        uniforms: {
          uOffset: { value: 0 },
          uReveal: { value: 0 },
          uVis: { value: 1 },
          uDawn: { value: 0 },
          uFogDensity: { value: 0.01 },
          uFogColor: { value: new THREE.Color() },
          uLampSpacing: { value: LAMP_SPACING },
          uTime: { value: 0 },
          uGrid: { value: 1 },
          uTrucks: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
        },
      }),
    [],
  );

  useFrame(() => {
    const u = mat.uniforms;
    u.uOffset.value = frame.offset;
    u.uReveal.value = Math.min(1, frame.intro * 1.25);
    u.uVis.value = frame.params.road;
    u.uDawn.value = frame.params.dawn;
    u.uFogDensity.value = frame.params.fog;
    u.uFogColor.value.copy(skyState.fog);
    u.uTime.value = frame.time;
    u.uGrid.value = 1 - frame.params.terminal * 0.6;
    TRUCK_KEYS.forEach((k, i) => {
      const t = frame.trucks[k];
      const on = t.visible ? Math.min(1, t.vis) * frame.params.road : 0;
      (u.uTrucks.value[i] as THREE.Vector4).set(t.x, t.z - 11.9, on, t.z + 12.45);
    });
  });

  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, -120]} material={mat} renderOrder={-1}>
      <planeGeometry args={[1400, 1400, 1, 1]} />
    </mesh>
  );
}

/** Repeating street furniture: positioned in road space, the whole group slides by (offset mod spacing). */
function Furniture() {
  const root = useRef<THREE.Group>(null);
  const lampsGroup = useRef<THREE.Group>(null);
  const postsGroup = useRef<THREE.Group>(null);
  const reflGroup = useRef<THREE.Group>(null);
  const headsRef = useRef<THREE.InstancedMesh>(null);

  const { poleGeo, headGeo, lampCount, postGeo, postCount, reflGeo, reflCount, barrierGeo, railGeo } = useMemo(() => {
    // Street lamp: median pole with two arms.
    const pole = new THREE.CylinderGeometry(0.11, 0.16, 10.5, 10);
    pole.translate(0, 5.25, 0);
    const armL = new THREE.BoxGeometry(4.2, 0.12, 0.14);
    armL.translate(2.0, 10.3, 0);
    const armR = armL.clone();
    armR.translate(-4.0, 0, 0);
    const poleGeo = mergeGeometries([pole.toNonIndexed(), armL.toNonIndexed(), armR.toNonIndexed()]);
    const hL = new THREE.BoxGeometry(0.9, 0.12, 0.38);
    hL.translate(4.15, 10.2, 0);
    const hR = hL.clone();
    hR.translate(-8.3, 0, 0);
    const headGeo = mergeGeometries([hL, hR]);
    const lampCount = 16;

    // Guardrail posts (right side) — spacing 4 m.
    const postGeo = new THREE.BoxGeometry(0.12, 0.8, 0.12);
    postGeo.translate(0, 0.4, 0);
    const postCount = 100;

    // Reflectors on the barrier and delineators.
    const reflGeo = new THREE.BoxGeometry(0.1, 0.1, 0.04);
    const reflCount = 60;

    // Median jersey barrier (continuous) and W-beam rail.
    const shape = new THREE.Shape();
    shape.moveTo(-0.3, 0);
    shape.lineTo(-0.24, 0.08);
    shape.lineTo(-0.12, 0.33);
    shape.lineTo(-0.08, 0.82);
    shape.lineTo(0.08, 0.82);
    shape.lineTo(0.12, 0.33);
    shape.lineTo(0.24, 0.08);
    shape.lineTo(0.3, 0);
    const barrierGeo = new THREE.ExtrudeGeometry(shape, { depth: ROAD_LEN, bevelEnabled: false });
    barrierGeo.translate(0, 0, ROAD_Z0);
    const railGeo = new THREE.BoxGeometry(0.08, 0.32, ROAD_LEN);
    railGeo.translate(0, 0.7, ROAD_Z0 + ROAD_LEN / 2);
    return { poleGeo, headGeo, lampCount, postGeo, postCount, reflGeo, reflCount, barrierGeo, railGeo };
  }, []);

  const mats = useMemo(
    () => ({
      pole: new THREE.MeshStandardMaterial({ color: "#2a2f36", metalness: 0.7, roughness: 0.45, transparent: true }),
      head: new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, transparent: true }),
      concrete: new THREE.MeshStandardMaterial({ color: "#4a4f57", roughness: 0.9, metalness: 0 }),
      rail: new THREE.MeshStandardMaterial({ color: "#8c939c", metalness: 0.85, roughness: 0.35 }),
      refl: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.8, 0.15), toneMapped: false }),
    }),
    [],
  );

  const setupLamps = (m: THREE.InstancedMesh | null) => {
    if (!m || m.userData.ready) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < lampCount; i++) {
      o.position.set(-8.6, 0, lampZ(i));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt?.(i, new THREE.Color(0, 0, 0));
    }
    m.instanceMatrix.needsUpdate = true;
    m.userData.ready = true;
  };
  const setupPosts = (m: THREE.InstancedMesh | null) => {
    if (!m || m.userData.ready) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < postCount; i++) {
      o.position.set(8.6, 0, -300 + i * 4);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
    m.userData.ready = true;
  };
  const setupRefl = (m: THREE.InstancedMesh | null) => {
    if (!m || m.userData.ready) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < reflCount; i++) {
      const left = i % 2 === 0;
      o.position.set(left ? -8.6 : 8.6, left ? 0.86 : 0.98, -330 + Math.floor(i / 2) * 16);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
    m.userData.ready = true;
  };

  const headColor = useMemo(() => new THREE.Color(), []);
  const lampA = useRef<THREE.PointLight>(null);
  const lampB = useRef<THREE.PointLight>(null);
  useFrame(() => {
    const off = frame.offset;
    const z0 = ((off % LAMP_SPACING) + LAMP_SPACING) % LAMP_SPACING;
    if (lampsGroup.current) lampsGroup.current.position.z = off % LAMP_SPACING;
    // The two lamps nearest the trucks cast real light, so highlights sweep over the bodywork as they pass.
    // Out of town at dawn: the lit stretch ends, so the lamps fade out (keeps the contact headline clear).
    const lampVis = 1 - THREE.MathUtils.smoothstep(frame.params.dawn, 0.35, 0.9);
    mats.pole.opacity = lampVis;
    mats.head.opacity = lampVis;
    if (lampsGroup.current) lampsGroup.current.visible = lampVis > 0.01;
    const li = 230 * frame.params.road * lampVis * THREE.MathUtils.smoothstep(frame.intro, 0.05, 0.4);
    if (lampA.current) {
      lampA.current.position.z = z0 - LAMP_SPACING;
      lampA.current.intensity = li;
    }
    if (lampB.current) {
      lampB.current.position.z = z0;
      lampB.current.intensity = li;
    }
    if (postsGroup.current) postsGroup.current.position.z = off % 4;
    if (reflGroup.current) reflGroup.current.position.z = off % 16;
    const vis = frame.params.road;
    if (root.current) {
      root.current.visible = vis > 0.01;
      root.current.scale.y = Math.max(0.001, THREE.MathUtils.smootherstep(vis, 0, 1));
    }
    // Lamp heads switch on one after another during the intro (near to far).
    const heads = headsRef.current;
    if (heads && (frame.intro < 1 || !heads.userData.lit)) {
      const z0 = lampsGroup.current?.position.z ?? 0;
      const radius = Math.min(1, frame.intro * 1.25) * 440;
      for (let i = 0; i < lampCount; i++) {
        const z = lampZ(i) + z0;
        const on = 1 - THREE.MathUtils.smoothstep(Math.abs(z), radius - 40, radius);
        headColor.setRGB(3.2 * on, 2.7 * on, 2.1 * on);
        heads.setColorAt(i, headColor);
      }
      if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
      heads.userData.lit = frame.intro >= 1;
    }
  });

  return (
    <group ref={root}>
      <pointLight ref={lampA} position={[-4.45, 9.7, 0]} color="#ffd9a8" distance={70} decay={2} intensity={0} />
      <pointLight ref={lampB} position={[-4.45, 9.7, 0]} color="#ffd9a8" distance={70} decay={2} intensity={0} />
      <group ref={lampsGroup}>
        <instancedMesh ref={setupLamps} args={[poleGeo, mats.pole, lampCount]} frustumCulled={false} />
        <instancedMesh
          ref={(m) => {
            setupLamps(m);
            headsRef.current = m;
          }}
          args={[headGeo, mats.head, lampCount]}
          frustumCulled={false}
        />
      </group>
      <group ref={postsGroup}>
        <instancedMesh ref={setupPosts} args={[postGeo, mats.rail, postCount]} frustumCulled={false} />
      </group>
      <group ref={reflGroup}>
        <instancedMesh ref={setupRefl} args={[reflGeo, mats.refl, reflCount]} frustumCulled={false} />
      </group>
      <mesh geometry={barrierGeo} material={mats.concrete} position={[-8.6, 0, 0]} />
      <mesh geometry={railGeo} material={mats.rail} position={[8.66, 0, 0]} />
    </group>
  );
}

export function Road() {
  return (
    <>
      <Ground />
      <Furniture />
    </>
  );
}
