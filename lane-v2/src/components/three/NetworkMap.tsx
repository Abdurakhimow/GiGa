"use client";
// Scene 04: the highway dissolves into a 3D dot-matrix map of the lower 48 with animated lanes between hubs.
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { frame } from "./frame";
import { useHtmlPortal } from "./useHtmlPortal";
import { skyState } from "./Sky";
import { HUBS, ROUTES } from "@/lib/content";
import { asset } from "@/lib/config";
import { useSite } from "@/lib/store";

const S = 0.22; // metres per SVG unit
export const mapPos = (x: number, y: number) => new THREE.Vector3((x - 500) * S, 0, (y - 320) * S);

const dotVert = /* glsl */ `
attribute float aLevel;
attribute float aDelay;
uniform float uRise, uTime;
varying float vLevel; varying float vTop; varying vec3 vWorld; varying float vRise;
void main(){
  float r = clamp((uRise * 1.7 - aDelay * 0.7), 0.0, 1.0);
  r = r * r * (3.0 - 2.0 * r);
  vRise = r;
  // dot spacing is ~1.2 m: keep cells apart and low, so the map reads as a matrix, with only dense areas rising
  float h = aLevel < 0.5 ? 0.14 : aLevel < 1.5 ? 0.32 : aLevel < 2.5 ? 0.75 : 1.7;
  h *= 1.0 + 0.12 * sin(uTime * 1.4 + aDelay * 40.0) * step(2.5, aLevel);
  float rad = 0.36 + aLevel * 0.035;
  vec3 p = position;
  p.xz *= rad * mix(0.4, 1.0, r);
  p.y *= h * r + 0.001;
  vTop = position.y;
  vLevel = aLevel;
  vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const dotFrag = /* glsl */ `
uniform float uVis, uFogDensity; uniform vec3 uFogColor;
varying float vLevel; varying float vTop; varying vec3 vWorld; varying float vRise;
void main(){
  vec3 c0 = vec3(0.07, 0.15, 0.30);
  vec3 c1 = vec3(0.15, 0.30, 0.58);
  vec3 c2 = vec3(0.32, 0.55, 0.95);
  vec3 c3 = vec3(0.85, 0.92, 1.0);
  vec3 c = vLevel < 0.5 ? c0 : vLevel < 1.5 ? c1 : vLevel < 2.5 ? c2 : c3;
  float shade = mix(0.55, 1.0, vTop);
  vec3 col = c * shade;
  if (vLevel > 2.5) col *= 1.0 + vTop * 1.4;   // brightest cells bloom slightly
  float dist = length(vWorld - cameraPosition);
  float f = 1.0 - exp(-pow(uFogDensity * dist, 2.0));
  col = mix(col, uFogColor, f);
  gl_FragColor = vec4(col, uVis * vRise);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const routeVert = /* glsl */ `
varying float vU;
void main(){ vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const routeFrag = /* glsl */ `
uniform float uDraw, uTime, uPhase, uVis;
varying float vU;
void main(){
  if (vU > uDraw) discard;
  float head = smoothstep(uDraw - 0.08, uDraw, vU) * step(uDraw, 0.999);
  float pulse = smoothstep(0.09, 0.0, abs(fract(uTime * 0.18 + uPhase) - vU));
  vec3 base = mix(vec3(0.12, 0.42, 1.0), vec3(0.55, 0.75, 1.0), vU);
  vec3 col = base * (1.2 + pulse * 3.0 + head * 3.0);
  gl_FragColor = vec4(col, uVis * (0.65 + pulse * 0.35));
}`;

interface DotsData {
  dots: number[];
}

function Dots({ data }: { data: DotsData }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = data.dots.length / 3;
  const { geo, mat } = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 6, 1);
    g.translate(0, 0.5, 0);
    const lv = new Float32Array(count);
    const dl = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const x = data.dots[i * 3];
      const y = data.dots[i * 3 + 1];
      lv[i] = data.dots[i * 3 + 2];
      const d = Math.hypot(x - 480, y - 300) / 560;
      dl[i] = Math.min(1, d * 0.85 + Math.random() * 0.15);
    }
    g.setAttribute("aLevel", new THREE.InstancedBufferAttribute(lv, 1));
    g.setAttribute("aDelay", new THREE.InstancedBufferAttribute(dl, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: dotVert,
      fragmentShader: dotFrag,
      transparent: true,
      uniforms: {
        uRise: { value: 0 },
        uTime: { value: 0 },
        uVis: { value: 0 },
        uFogDensity: { value: 0.003 },
        uFogColor: { value: new THREE.Color() },
      },
    });
    return { geo: g, mat: m };
  }, [data, count]);

  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      o.position.copy(mapPos(data.dots[i * 3], data.dots[i * 3 + 1]));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [data, count]);

  useFrame(() => {
    const w = frame.params.map;
    const u = mat.uniforms;
    u.uRise.value = w;
    u.uVis.value = Math.min(1, w * 2);
    u.uTime.value = frame.time;
    u.uFogDensity.value = frame.params.fog;
    u.uFogColor.value.copy(skyState.fog);
  });

  return <instancedMesh ref={ref} args={[geo, mat, count]} frustumCulled={false} />;
}

function Routes() {
  const isMobile = useSite((s) => s.isMobile);
  const routes = useMemo(() => {
    const hub = Object.fromEntries(HUBS.map((h) => [h.id, h]));
    return ROUTES.map(([a, b], i) => {
      const A = mapPos(hub[a].x, hub[a].y).setY(0.6);
      const B = mapPos(hub[b].x, hub[b].y).setY(0.6);
      const d = A.distanceTo(B);
      const mid = A.clone().lerp(B, 0.5).setY(d * 0.22 + 2);
      const curve = new THREE.QuadraticBezierCurve3(A, mid, B);
      const geo = new THREE.TubeGeometry(curve, 80, 0.28, 6, false);
      const mat = new THREE.ShaderMaterial({
        vertexShader: routeVert,
        fragmentShader: routeFrag,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        uniforms: { uDraw: { value: 0 }, uTime: { value: 0 }, uPhase: { value: i * 0.137 }, uVis: { value: 0 } },
      });
      return { curve, geo, mat, delay: (i / ROUTES.length) * 0.5 };
    });
  }, []);

  const markers = useRef<THREE.InstancedMesh>(null);
  const markerGeo = useMemo(() => new THREE.SphereGeometry(0.9, 12, 8), []);
  const markerMat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.6, 3.2), toneMapped: false, transparent: true }), []);
  const o = useMemo(() => new THREE.Object3D(), []);

  useFrame(() => {
    const w = frame.params.map;
    const draw = THREE.MathUtils.smoothstep(w, 0.45, 1);
    for (const r of routes) {
      r.mat.uniforms.uDraw.value = THREE.MathUtils.clamp((draw - r.delay) / 0.5, 0, 1);
      r.mat.uniforms.uTime.value = frame.time;
      r.mat.uniforms.uVis.value = w;
    }
    const m = markers.current;
    if (m) {
      m.visible = w > 0.6;
      markerMat.opacity = THREE.MathUtils.smoothstep(w, 0.6, 1);
      routes.forEach((r, i) => {
        const t = (frame.time * (0.05 + (i % 3) * 0.015) + i * 0.31) % 1;
        o.position.copy(r.curve.getPointAt(t));
        o.scale.setScalar(isMobile ? 1.4 : 1);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {routes.map((r, i) => (
        <mesh key={i} geometry={r.geo} material={r.mat} renderOrder={3} frustumCulled={false} />
      ))}
      <instancedMesh ref={markers} args={[markerGeo, markerMat, routes.length]} frustumCulled={false} renderOrder={4} />
    </group>
  );
}

function Hubs() {
  const portal = useHtmlPortal();
  const ring = useRef<THREE.InstancedMesh>(null);
  const beam = useRef<THREE.InstancedMesh>(null);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const ringGeo = useMemo(() => {
    const g = new THREE.RingGeometry(1.6, 2.0, 40);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const beamGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.12, 0.12, 14, 8, 1, true);
    g.translate(0, 7, 0);
    return g;
  }, []);
  const ringMat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 1.0, 2.6), toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), []);
  const beamMat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 0.7, 2.0), toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  const o = useMemo(() => new THREE.Object3D(), []);
  const positions = useMemo(() => HUBS.map((h) => mapPos(h.x, h.y)), []);

  useFrame(() => {
    const w = frame.params.map;
    const show = THREE.MathUtils.smoothstep(w, 0.55, 1);
    ringMat.opacity = show * 0.9;
    beamMat.opacity = show * 0.35;
    const r = ring.current;
    const b = beam.current;
    if (r && b) {
      r.visible = b.visible = show > 0.01;
      positions.forEach((p, i) => {
        const k = 1 + ((frame.time * 0.6 + i * 0.17) % 1) * 1.6;
        o.position.set(p.x, 0.2, p.z);
        o.scale.setScalar(k);
        o.updateMatrix();
        r.setMatrixAt(i, o.matrix);
        o.scale.set(1, show, 1);
        o.updateMatrix();
        b.setMatrixAt(i, o.matrix);
      });
      r.instanceMatrix.needsUpdate = true;
      b.instanceMatrix.needsUpdate = true;
    }
    labels.current.forEach((el) => {
      if (el) el.style.opacity = String(show);
    });
  });

  return (
    <group>
      <instancedMesh ref={ring} args={[ringGeo, ringMat, HUBS.length]} frustumCulled={false} renderOrder={3} />
      <instancedMesh ref={beam} args={[beamGeo, beamMat, HUBS.length]} frustumCulled={false} renderOrder={3} />
      {HUBS.map((h, i) => (
        <Html key={h.id} portal={portal} position={[positions[i].x, 15, positions[i].z]} center zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
          <div
            ref={(el) => {
              labels.current[i] = el;
            }}
            className="map-label"
            style={{ opacity: 0 }}
          >
            <span className="map-label-dot" />
            {h.name}
          </div>
        </Html>
      ))}
    </group>
  );
}

export function NetworkMap() {
  const [data, setData] = useState<DotsData | null>(null);
  const group = useRef<THREE.Group>(null);
  useEffect(() => {
    let alive = true;
    fetch(asset("/data/us-dots.json"))
      .then((r) => r.json())
      .then((d) => alive && setData(d))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  useFrame(() => {
    if (group.current) group.current.visible = frame.params.map > 0.002;
  });
  return (
    <group ref={group} visible={false}>
      {data && <Dots data={data} />}
      <Routes />
      <Hubs />
    </group>
  );
}
