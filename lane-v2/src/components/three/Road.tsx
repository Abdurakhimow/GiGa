"use client";
// The interstate in daylight: one procedural ground shader (concrete lanes, asphalt shoulders, markings,
// radial "transform" into a grid floor), plus instanced street furniture that scrolls with the world offset.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { frame } from "./frame";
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
uniform float uOffset, uReveal, uVis, uDark, uFogDensity, uGrid;
uniform vec3 uFogColor;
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
  float oppLanes = step(-23.0, x) * step(x, -12.0);
  float paved = max(ourPaved, oppPaved);
  float lanes = max(ourLanes, oppLanes);

  // --- surfaces: concrete lanes with transverse joints every 4.6 m, asphalt shoulders ---
  float n1 = noise(vec2(x * 2.7, zr * 2.7));
  float n2 = noise(vec2(x * 0.35, zr * 0.12));
  vec3 concrete = vec3(0.37, 0.38, 0.39) * (0.9 + n1 * 0.08 + n2 * 0.1);
  float lanePos = fract((x + 5.4) / 3.6);
  float tracks = (band(lanePos, 0.27, 0.16) + band(lanePos, 0.73, 0.16)) * ourLanes;
  concrete *= 1.0 - tracks * 0.08;
  concrete *= 1.0 - band(fract(zr / 4.6), 0.5, 0.012) * 0.35 * lanes;
  vec3 shoulder = vec3(0.15, 0.155, 0.16) * (0.9 + n1 * 0.12);
  vec3 terrain = vec3(0.30, 0.315, 0.32) * (0.82 + noise(vec2(x * 0.12, zr * 0.12)) * 0.3 + n1 * 0.05);
  vec3 base = mix(terrain, mix(shoulder, concrete, lanes), paved);
  base = mix(base, vec3(0.42, 0.43, 0.44), median);

  // --- markings (US layout: yellow left edge, white right edge, 10 ft dash / 30 ft gap) ---
  float dash = step(fract(zr / 12.2), 0.25);
  float white = band(x, 5.25, 0.15) + (band(x, -1.8, 0.13) + band(x, 1.8, 0.13)) * dash
              + band(x, -22.45, 0.15) + (band(x, -15.4, 0.13) + band(x, -19.0, 0.13)) * dash;
  float yellow = band(x, -5.25, 0.15) + band(x, -11.75, 0.15);
  float reveal = 1.0 - smoothstep(uReveal * 440.0 - 40.0, uReveal * 440.0, abs(vWorld.z));
  float mk = clamp(white + yellow, 0.0, 1.0) * reveal * paved;
  vec3 paint = mix(vec3(0.86), vec3(0.82, 0.56, 0.1), clamp(yellow, 0.0, 1.0));
  vec3 road = mix(base, paint, mk) * mix(1.0, 0.12, uDark);

  // --- grid floor revealed when the highway "transforms" (terminal / map scenes) ---
  vec2 gp = vWorld.xz / 8.0;
  vec2 gg = abs(fract(gp - 0.5) - 0.5) / fwidth(gp);
  float grid = 1.0 - min(min(gg.x, gg.y), 1.0);
  vec2 gp2 = vWorld.xz / 40.0;
  vec2 gg2 = abs(fract(gp2 - 0.5) - 0.5) / fwidth(gp2);
  float grid2 = 1.0 - min(min(gg2.x, gg2.y), 1.0);
  vec3 dayFloor = vec3(0.56, 0.58, 0.6) * (1.0 - (grid * 0.08 + grid2 * 0.14) * uGrid);
  vec3 nightFloor = vec3(0.010, 0.016, 0.028) + vec3(0.06, 0.15, 0.36) * (grid * 0.22 + grid2 * 0.35) * uGrid;
  vec3 floorCol = mix(dayFloor, nightFloor, uDark);

  float r = length(vWorld.xz);
  float th = mix(-40.0, 720.0, uVis) + (noise(vWorld.xz * 0.04) - 0.5) * 36.0;
  float roadMask = 1.0 - smoothstep(th - 4.0, th, r);
  float edge = (uVis > 0.002 && uVis < 0.998) ? exp(-abs(r - th) / 1.6) : 0.0;
  vec3 col = mix(floorCol, road, roadMask);
  col = mix(col, vec3(0.02, 0.18, 1.0), edge * 0.75);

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
          uDark: { value: 0 },
          uFogDensity: { value: 0.01 },
          uFogColor: { value: new THREE.Color() },
          uGrid: { value: 1 },
        },
      }),
    [],
  );

  useFrame(() => {
    const u = mat.uniforms;
    u.uOffset.value = frame.offset;
    u.uReveal.value = Math.min(1, frame.intro * 1.25);
    u.uVis.value = frame.params.road;
    u.uDark.value = skyState.dark;
    u.uFogDensity.value = frame.params.fog;
    u.uFogColor.value.copy(skyState.fog);
    u.uGrid.value = 1 - frame.params.terminal * 0.6;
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
      pole: new THREE.MeshStandardMaterial({ color: "#9aa1a9", metalness: 0.6, roughness: 0.42, transparent: true }),
      head: new THREE.MeshStandardMaterial({ color: "#5b626b", metalness: 0.4, roughness: 0.5, transparent: true }),
      concrete: new THREE.MeshStandardMaterial({ color: "#c3c8cd", roughness: 0.92, metalness: 0 }),
      rail: new THREE.MeshStandardMaterial({ color: "#b2b9c1", metalness: 0.8, roughness: 0.35 }),
      refl: new THREE.MeshBasicMaterial({ color: "#e09a1a" }),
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

  useFrame(() => {
    const off = frame.offset;
    if (lampsGroup.current) lampsGroup.current.position.z = off % LAMP_SPACING;
    // Lamps fade out for the contact scene so no pole crosses the headline.
    const lampVis = frame.params.lamps;
    mats.pole.opacity = lampVis;
    mats.head.opacity = lampVis;
    if (lampsGroup.current) lampsGroup.current.visible = lampVis > 0.01;
    if (postsGroup.current) postsGroup.current.position.z = off % 4;
    if (reflGroup.current) reflGroup.current.position.z = off % 16;
    const vis = frame.params.road;
    if (root.current) {
      root.current.visible = vis > 0.01;
      root.current.scale.y = Math.max(0.001, THREE.MathUtils.smootherstep(vis, 0, 1));
    }
  });

  return (
    <group ref={root}>
      <group ref={lampsGroup}>
        <instancedMesh ref={setupLamps} args={[poleGeo, mats.pole, lampCount]} frustumCulled={false} />
        <instancedMesh ref={setupLamps} args={[headGeo, mats.head, lampCount]} frustumCulled={false} />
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
