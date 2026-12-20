"use client";
// Night / blue-hour sky dome, distant hill silhouettes, fog and the key lights.
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { frame } from "./frame";

/** Colours shared with the custom shaders (road, map) so their fog matches the sky. */
export const skyState = {
  fog: new THREE.Color("#08132a"),
  horizon: new THREE.Color(),
};

const NIGHT = { zenith: new THREE.Color("#010309"), horizon: new THREE.Color("#0a1833"), glow: new THREE.Color("#16346e"), fog: new THREE.Color("#07122a") };
const DAWN = { zenith: new THREE.Color("#06122b"), horizon: new THREE.Color("#1f3c6c"), glow: new THREE.Color("#8eaad9"), fog: new THREE.Color("#152b52") };
const MAP = { fog: new THREE.Color("#040a17") };

const skyVert = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz);
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}`;
const skyFrag = /* glsl */ `
uniform vec3 uZenith, uHorizon, uGlow; uniform float uDawn, uTime, uStars;
varying vec3 vDir;
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(uHorizon, uZenith, smoothstep(-0.02, 0.55, h));
  col += uGlow * exp(-abs(h) * 12.0) * 0.75;
  vec2 dir = normalize(d.xz + 1e-5);
  float toward = max(0.0, dot(dir, vec2(0.0, -1.0)));
  col += vec3(1.0, 0.62, 0.36) * uDawn * pow(toward, 5.0) * exp(-max(h, 0.0) * 10.0) * 0.55;
  vec2 sp = vec2(atan(d.z, d.x) * 180.0, h * 260.0);
  vec2 cell = floor(sp);
  float s = hash(cell);
  vec2 f = fract(sp) - 0.5;
  float star = step(0.9965, s) * smoothstep(0.35, 0.0, length(f)) * smoothstep(0.08, 0.45, h);
  star *= 0.6 + 0.4 * sin(uTime * 2.0 + s * 80.0);
  col += vec3(0.75, 0.85, 1.0) * star * uStars * (1.0 - uDawn * 0.85);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function Hills() {
  const geo = useMemo(() => {
    const seg = 220;
    const pos: number[] = [];
    const idx: number[] = [];
    const R = 760;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const h =
        18 +
        Math.sin(a * 3.0 + 0.6) * 14 +
        Math.sin(a * 7.0 + 1.9) * 9 +
        Math.sin(a * 17.0 + 0.3) * 4 +
        Math.max(0, Math.sin(a * 2.0 - 0.4)) * 30;
      const x = Math.cos(a) * R;
      const z = Math.sin(a) * R - 120;
      pos.push(x, -10, z, x, h, z);
      if (i < seg) {
        const k = i * 2;
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    return g;
  }, []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#050b18", fog: false, side: THREE.DoubleSide }), []);
  const night = useMemo(() => new THREE.Color("#030812"), []);
  const dawn = useMemo(() => new THREE.Color("#152747"), []);
  useFrame(() => {
    mat.color.copy(night).lerp(dawn, frame.params.dawn);
    mat.opacity = 1;
  });
  return <mesh geometry={geo} material={mat} renderOrder={-2} />;
}

export function Sky() {
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const moon = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVert,
        fragmentShader: skyFrag,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uZenith: { value: new THREE.Color() },
          uHorizon: { value: new THREE.Color() },
          uGlow: { value: new THREE.Color() },
          uDawn: { value: 0 },
          uTime: { value: 0 },
          uStars: { value: 1 },
        },
      }),
    [],
  );

  const fog = useMemo(() => new THREE.FogExp2("#07122a", 0.01), []);
  scene.fog = fog;

  useFrame(() => {
    const p = frame.params;
    const k = p.dawn;
    const u = mat.uniforms;
    u.uZenith.value.copy(NIGHT.zenith).lerp(DAWN.zenith, k);
    u.uHorizon.value.copy(NIGHT.horizon).lerp(DAWN.horizon, k);
    u.uGlow.value.copy(NIGHT.glow).lerp(DAWN.glow, k);
    u.uDawn.value = k;
    u.uTime.value = frame.time;
    u.uStars.value = 1 - p.map * 0.3;
    skyState.fog.copy(NIGHT.fog).lerp(DAWN.fog, k).lerp(MAP.fog, p.map * 0.85);
    skyState.horizon.copy(u.uHorizon.value);
    fog.color.copy(skyState.fog);
    fog.density = p.fog;
    gl.toneMappingExposure = p.exposure * Math.min(1, 0.25 + frame.intro * 1.5);
    if (moon.current) moon.current.intensity = 1.5 + k * 1.2;
    if (hemi.current) hemi.current.intensity = 0.5 + k * 0.6;
    // Soft fill from just above the camera, so whichever side of a vehicle we look at keeps its form.
    const f = fill.current;
    if (f) {
      f.position.set(camera.position.x, camera.position.y + 9, camera.position.z);
      f.target.position.set(frame.focus.x, 1.5, frame.focus.z);
      f.target.updateMatrixWorld();
    }
  });

  return (
    <>
      <mesh material={mat} renderOrder={-3} frustumCulled={false}>
        <sphereGeometry args={[1800, 32, 16]} />
      </mesh>
      <Hills />
      <hemisphereLight ref={hemi} args={["#7d93c4", "#0a0c10", 0.5]} />
      <directionalLight ref={moon} position={[-40, 60, -30]} intensity={1.5} color="#c9d6ff" />
      <directionalLight position={[30, 12, 40]} intensity={0.55} color="#4b7dff" />
      <directionalLight ref={fill} intensity={0.75} color="#d9e4ff" />
    </>
  );
}
