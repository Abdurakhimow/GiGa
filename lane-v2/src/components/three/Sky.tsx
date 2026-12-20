"use client";
// Sky dome, distant hill silhouettes, fog and the key lights. Daylight everywhere except the network
// map, which is shown at night (params.dark).
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { frame } from "./frame";
import { useSite } from "@/lib/store";

/** Colours shared with the custom shaders (road, map) so their fog matches the sky. */
export const skyState = {
  fog: new THREE.Color("#e9ecef"),
  horizon: new THREE.Color(),
  /** 0 = day, 1 = night; params.dark remapped so the switch happens mid-transition. */
  dark: 0,
};

/** Day haze is the page colour, so the world fades into the page at the horizon. */
const DAY = { zenith: new THREE.Color("#ccd5df"), horizon: new THREE.Color("#f4f6f8"), glow: new THREE.Color("#fafbfc"), fog: new THREE.Color("#f4f6f8") };
const NIGHT = { zenith: new THREE.Color("#010309"), horizon: new THREE.Color("#0a1833"), glow: new THREE.Color("#16346e"), fog: new THREE.Color("#040a17") };

const skyVert = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz);
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}`;
const skyFrag = /* glsl */ `
uniform vec3 uZenith, uHorizon, uGlow; uniform float uDark, uTime, uStars;
varying vec3 vDir;
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(uHorizon, uZenith, smoothstep(-0.02, 0.55, h));
  col = mix(col, uGlow, exp(-abs(h) * 12.0) * mix(0.6, 0.0, uDark));
  col += uGlow * exp(-abs(h) * 12.0) * 0.75 * uDark;
  vec2 sp = vec2(atan(d.z, d.x) * 180.0, h * 260.0);
  vec2 cell = floor(sp);
  float s = hash(cell);
  vec2 f = fract(sp) - 0.5;
  float star = step(0.9965, s) * smoothstep(0.35, 0.0, length(f)) * smoothstep(0.08, 0.45, h);
  star *= 0.6 + 0.4 * sin(uTime * 2.0 + s * 80.0);
  col += vec3(0.75, 0.85, 1.0) * star * uStars * uDark;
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
  const day = useMemo(() => new THREE.Color("#d8dee4"), []);
  const night = useMemo(() => new THREE.Color("#030812"), []);
  useFrame(() => {
    mat.color.copy(day).lerp(night, skyState.dark);
  });
  return <mesh geometry={geo} material={mat} renderOrder={-2} />;
}

export function Sky() {
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const sun = useRef<THREE.DirectionalLight>(null);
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
          uDark: { value: 0 },
          uTime: { value: 0 },
          uStars: { value: 1 },
        },
      }),
    [],
  );

  const fog = useMemo(() => new THREE.FogExp2("#e9ecef", 0.01), []);
  const sunDay = useMemo(() => new THREE.Color("#fff4e8"), []);
  const sunNight = useMemo(() => new THREE.Color("#c9d6ff"), []);
  const hemiSky = useMemo(() => [new THREE.Color("#ffffff"), new THREE.Color("#7d93c4")], []);
  const hemiGround = useMemo(() => [new THREE.Color("#a9b0b8"), new THREE.Color("#0a0c10")], []);
  const rimDay = useMemo(() => new THREE.Color("#e1e9f7"), []);
  const rimNight = useMemo(() => new THREE.Color("#4b7dff"), []);
  const rim = useRef<THREE.DirectionalLight>(null);
  scene.fog = fog;

  useFrame(() => {
    const p = frame.params;
    const k = THREE.MathUtils.smoothstep(p.dark, 0.3, 0.7);
    skyState.dark = k;
    // The HTML overlay follows the scene's light (with hysteresis so it never flickers).
    const dark = useSite.getState().sceneDark;
    if (!dark && k > 0.55) useSite.getState().setSceneDark(true);
    else if (dark && k < 0.45) useSite.getState().setSceneDark(false);
    const u = mat.uniforms;
    u.uZenith.value.copy(DAY.zenith).lerp(NIGHT.zenith, k);
    u.uHorizon.value.copy(DAY.horizon).lerp(NIGHT.horizon, k);
    u.uGlow.value.copy(DAY.glow).lerp(NIGHT.glow, k);
    u.uDark.value = k;
    u.uTime.value = frame.time;
    u.uStars.value = 0.7;
    skyState.fog.copy(DAY.fog).lerp(NIGHT.fog, k);
    skyState.horizon.copy(u.uHorizon.value);
    fog.color.copy(skyState.fog);
    fog.density = p.fog;
    gl.toneMappingExposure = p.exposure * Math.min(1, 0.8 + frame.intro);
    if (sun.current) {
      sun.current.color.copy(sunDay).lerp(sunNight, k);
      sun.current.intensity = THREE.MathUtils.lerp(3.1, 1.5, k);
    }
    if (hemi.current) {
      hemi.current.color.copy(hemiSky[0]).lerp(hemiSky[1], k);
      hemi.current.groundColor.copy(hemiGround[0]).lerp(hemiGround[1], k);
      hemi.current.intensity = THREE.MathUtils.lerp(0.9, 0.5, k);
    }
    if (rim.current) {
      rim.current.color.copy(rimDay).lerp(rimNight, k);
      rim.current.intensity = THREE.MathUtils.lerp(0.6, 0.55, k);
    }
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
      <hemisphereLight ref={hemi} args={["#ffffff", "#a9b0b8", 1.15]} />
      <directionalLight ref={sun} position={[-40, 60, -30]} intensity={2.6} color="#fff4e8" />
      <directionalLight ref={rim} position={[30, 12, 40]} intensity={0.6} color="#e1e9f7" />
      <directionalLight ref={fill} intensity={0.45} color="#eef2f8" />
    </>
  );
}
