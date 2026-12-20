"use client";
// Runs first every frame: smooths scroll, blends scene parameters, moves the "treadmill" world,
// and computes every truck's position (scene slots + overtake sequence + intro entrance).
import { useFrame } from "@react-three/fiber";
import { useEffect } from "react";
import { frame, TRUCK_KEYS, type TruckKey } from "./frame";
import { runtime, useSite } from "@/lib/store";
import { SLOTS, sceneBlend, blendParams, sceneWeights, LANE, OVERTAKE_DURATION, smoothstep, lerp, clamp01, type Role } from "@/lib/scenes";
import type { VehicleId } from "@/lib/content";

const WHEEL_R = 0.53;

const damp = (c: number, t: number, lambda: number, dt: number) => lerp(c, t, 1 - Math.exp(-lambda * dt));
const easeInOutSine = (x: number) => 0.5 * (1 - Math.cos(Math.PI * clamp01(x)));
const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** Path of the truck that enters from behind in a passing lane and overtakes (p: 0..1). */
function incoming(p: number, lane: number) {
  const z = p < 0.62 ? lerp(74, -11, easeInOutSine(p / 0.62)) : lerp(-11, 0, easeInOutSine((p - 0.62) / 0.38));
  const x = lerp(lane, LANE.centre, smoothstep(0.55, 0.86, p));
  return { x, z };
}
/** Path of the truck being overtaken: it eases off and drops back out of view. */
function outgoing(p: number) {
  const k = clamp01((p - 0.06) / 0.94);
  return { x: LANE.centre, z: 172 * k * k };
}

const roleOf = (key: TruckKey, primary: VehicleId): Role => {
  if (key === "open2") return "extra1";
  if (key === "enclosed2") return "extra2";
  return key === primary ? "primary" : "secondary";
};

const prev: Record<TruckKey, { x: number; z: number }> = {
  open: { x: 0, z: 0 },
  enclosed: { x: 0, z: 0 },
  open2: { x: 0, z: 0 },
  enclosed2: { x: 0, z: 0 },
};

export function Director() {
  // Start an overtake whenever the primary vehicle changes.
  useEffect(() => {
    return useSite.subscribe((s, p) => {
      if (s.vehicle === p.vehicle) return;
      const o = runtime.overtake;
      o.from = p.vehicle;
      o.to = s.vehicle;
      if (s.reducedMotion) {
        o.active = false;
        o.p = 1;
        return;
      }
      // Pass on the camera's side, so the overtaking truck is never hidden behind the other one
      // (the fleet scene films the right-hand side, every other scene the left).
      o.lane = frame.weights[1] > 0.5 ? LANE.right : LANE.left;
      o.p = 0;
      o.active = true;
    });
  }, []);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    frame.time += dt;

    // Scroll coordinate (Lenis already smooths; this also smooths native/keyboard jumps).
    frame.s = damp(frame.s, runtime.scroll, 5.5, dt);
    const { a, b, t } = sceneBlend(frame.s);
    frame.a = a;
    frame.b = b;
    frame.t = t;
    sceneWeights(frame.s, frame.weights);
    blendParams(frame.s, frame.params);

    // Natural acceleration / braking toward the scene speed.
    const reduced = useSite.getState().reducedMotion;
    const targetSpeed = frame.params.speed * (reduced ? 0.5 : 1);
    const accel = targetSpeed > frame.speed ? 0.55 : 0.9;
    frame.speed = damp(frame.speed, targetSpeed, accel, dt);
    frame.offset += frame.speed * dt;
    runtime.speedMph = frame.speed * 2.23694;
    runtime.miles += (frame.speed * dt) / 1609.34;

    frame.intro = easeInOutCubic(clamp01(runtime.intro));

    // Overtake progress.
    const o = runtime.overtake;
    if (o.active) {
      o.p = Math.min(1, o.p + dt / OVERTAKE_DURATION);
      if (o.p >= 1) {
        o.active = false;
        useSite.getState().setSwitching(false);
      }
    }
    const wO = o.active ? frame.weights[0] + frame.weights[1] : 0;

    const primary = useSite.getState().vehicle;
    let focusX = 0;
    let focusZ = 0;

    for (const key of TRUCK_KEYS) {
      const role = roleOf(key, primary);
      const sa = SLOTS[a][role];
      const sb = SLOTS[b][role];
      let x = lerp(sa.x, sb.x, t);
      let z = lerp(sa.z, sb.z, t);
      let vis = lerp(sa.vis, sb.vis, t);

      if (wO > 0 && (key === o.to || key === o.from)) {
        const path = key === o.to ? incoming(o.p, o.lane) : outgoing(o.p);
        x = lerp(x, path.x, wO);
        z = lerp(z, path.z, wO);
        vis = Math.max(vis, wO * (key === o.from ? 1 - smoothstep(0.85, 1, o.p) : 1));
      }

      if (role === "primary") {
        focusX = x;
        focusZ = z;
      }
      // Intro: the primary truck drives in from the distance.
      if (role === "primary" && frame.intro < 1) z += (1 - frame.intro) * 140;

      const ts = frame.trucks[key];
      const pv = prev[key];
      const vx = (x - pv.x) / dt;
      const vz = (z - pv.z) / dt;
      pv.x = x;
      pv.z = z;
      const ground = frame.speed - vz; // forward ground speed
      const yawTarget = Math.max(-0.28, Math.min(0.28, -Math.atan2(vx, Math.max(4, Math.abs(ground)))));
      ts.yaw = damp(ts.yaw, Number.isFinite(yawTarget) ? yawTarget : 0, 6, dt);
      ts.trailerYaw = damp(ts.trailerYaw, ts.yaw, 2.2, dt);
      ts.x = x;
      ts.z = z;
      ts.vis = vis;
      ts.visible = vis > 0.02 && z < 230 && z > -300;
      ts.groundSpeed = ground;
      ts.spin += (ground / WHEEL_R) * dt;
    }

    // Camera focus: blend from the outgoing to the incoming truck during an overtake.
    if (wO > 0) {
      const f = smoothstep(0.2, 0.72, o.p);
      const pf = outgoing(o.p);
      const pt = incoming(o.p, o.lane);
      focusX = lerp(focusX, lerp(pf.x, pt.x, f), wO);
      focusZ = lerp(focusZ, lerp(pf.z, pt.z, f), wO);
    }
    frame.focus.x = focusX;
    frame.focus.z = focusZ;
    void state;
  }, -2);

  return null;
}
