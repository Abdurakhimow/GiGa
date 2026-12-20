"use client";
// Scroll-driven cinematic camera: blends the pose of the two active scenes, follows the primary truck,
// adds a subtle hand-held drift and pointer parallax, and damps everything for smooth interpolation.
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { frame } from "./frame";
import { SCENES, INTRO_POSE, lerp, smoothstep, type Pose } from "@/lib/scenes";
import { runtime, useSite } from "@/lib/store";

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();

function poseWorld(p: Pose, out: { pos: THREE.Vector3; target: THREE.Vector3 }) {
  const fx = frame.focus.x * p.follow;
  const fz = frame.focus.z * p.follow;
  out.pos.set(p.pos[0] + fx, p.pos[1], p.pos[2] + fz);
  out.target.set(p.target[0] + fx, p.target[1], p.target[2] + fz);
  return out;
}

export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const st = useMemo(
    () => ({
      a: { pos: new THREE.Vector3(), target: new THREE.Vector3() },
      b: { pos: new THREE.Vector3(), target: new THREE.Vector3() },
      i: { pos: new THREE.Vector3(), target: new THREE.Vector3() },
      pos: new THREE.Vector3(-26, 30, -70),
      target: new THREE.Vector3(0, 0, 10),
      fov: 40,
      init: false,
      px: 0,
      py: 0,
    }),
    [],
  );

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const { isMobile, reducedMotion } = useSite.getState();
    const pick = (i: number) => (isMobile && SCENES[i].mobilePose ? SCENES[i].mobilePose! : SCENES[i].pose);
    const pa = pick(frame.a);
    const pb = pick(frame.b);
    poseWorld(pa, st.a);
    poseWorld(pb, st.b);
    const desiredPos = tmpA.copy(st.a.pos).lerp(st.b.pos, frame.t);
    const desiredTarget = tmpB.copy(st.a.target).lerp(st.b.target, frame.t);
    let fov = lerp(pa.fov, pb.fov, frame.t);

    // During an overtake in the hero shot, ease the camera back and up so the passing truck reads in full.
    const ot = runtime.overtake;
    if (ot.active && frame.weights[0] > 0) {
      const e = Math.sin(Math.PI * smoothstep(0.06, 0.92, ot.p)) * frame.weights[0];
      desiredPos.x += 1.3 * e;
      desiredPos.y += 1.8 * e;
      desiredPos.z -= 9 * e;
      fov += 3 * e;
    }

    // Intro crane: from a high wide shot down to the hero framing.
    if (frame.intro < 1) {
      poseWorld(INTRO_POSE, st.i);
      const k = frame.intro;
      desiredPos.lerpVectors(st.i.pos, desiredPos, k);
      desiredTarget.lerpVectors(st.i.target, desiredTarget, k);
      fov = lerp(INTRO_POSE.fov, fov, k);
    }

    // Hand-held drift + pointer parallax (disabled for reduced motion).
    if (!reducedMotion) {
      const t = frame.time;
      const sway = frame.params.sway;
      st.px = lerp(st.px, runtime.pointer.x, 1 - Math.exp(-2.5 * dt));
      st.py = lerp(st.py, runtime.pointer.y, 1 - Math.exp(-2.5 * dt));
      desiredPos.x += (Math.sin(t * 0.31) * 0.35 + Math.sin(t * 0.73) * 0.12 + st.px * 0.9) * sway;
      desiredPos.y += (Math.sin(t * 0.47 + 1.3) * 0.18 + st.py * 0.45) * sway;
      desiredTarget.y += Math.sin(t * 0.39) * 0.06 * sway;
      // micro road vibration scaled by speed
      desiredPos.y += Math.sin(t * 23) * 0.006 * Math.min(1, frame.speed / 20) * sway;
    }

    // Low shots stay clear of the median (poles + barrier at x = -8.6), so nothing whips past the lens.
    if (frame.params.road > 0.5 && desiredPos.y < 13) desiredPos.x = Math.max(desiredPos.x, -7.0);

    if (!st.init) {
      st.pos.copy(desiredPos);
      st.target.copy(desiredTarget);
      st.fov = fov;
      st.init = true;
    }
    const k = 1 - Math.exp(-(reducedMotion ? 8 : 3.2) * dt);
    st.pos.lerp(desiredPos, k);
    st.target.lerp(desiredTarget, 1 - Math.exp(-(reducedMotion ? 8 : 4) * dt));
    st.fov = lerp(st.fov, fov, k);

    camera.position.copy(st.pos);
    camera.lookAt(st.target);
    if (Math.abs(camera.fov - st.fov) > 0.01) {
      camera.fov = st.fov;
      camera.updateProjectionMatrix();
    }
    void state;
  }, -1);

  return null;
}
