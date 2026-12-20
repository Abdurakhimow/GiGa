// Scene states for the scroll-driven story. One entry per section (scroll order).
// Camera poses with follow = 1 are relative to the primary truck; follow = 0 are absolute world coordinates.
// World coordinates: metres, Y up, trucks drive toward -Z; lane centres at x = -3.6 / 0 / 3.6.

export type V3 = [number, number, number];

export interface Pose {
  pos: V3;
  target: V3;
  fov: number;
  follow: number;
}

export interface SceneParams {
  speed: number; // world speed, m/s
  fog: number; // FogExp2 density
  exposure: number;
  road: number; // highway visibility
  map: number; // network map visibility
  terminal: number; // terminal visibility
  hud: number; // technology overlays
  dark: number; // 0 = daylight, 1 = night (the network map)
  lamps: number; // street-lamp visibility (0 keeps the contact headline clear)
  sway: number; // camera hand-held amount
}

export interface SceneDef {
  id: string;
  pose: Pose;
  mobilePose?: Pose;
  params: SceneParams;
}

const base: SceneParams = { speed: 24, fog: 0.011, exposure: 1, road: 1, map: 0, terminal: 0, hud: 0, dark: 0, lamps: 1, sway: 1 };

export const SCENES: SceneDef[] = [
  {
    id: "hero",
    pose: { pos: [-7.4, 1.8, -27], target: [3.5, 3.9, 0], fov: 32, follow: 1 },
    mobilePose: { pos: [-6.8, 2.2, -34], target: [0.6, 1.9, 0], fov: 46, follow: 1 },
    params: { ...base },
  },
  {
    id: "fleet",
    pose: { pos: [50, 4.8, -7], target: [0, 8.4, -7], fov: 32, follow: 1 },
    mobilePose: { pos: [62, 5, 0.5], target: [0, 1.2, 0.5], fov: 44, follow: 1 },
    params: { ...base, speed: 8, fog: 0.0045, sway: 0.5 },
  },
  {
    id: "services",
    pose: { pos: [-36, 27, -44], target: [19, 0, -14], fov: 36, follow: 1 },
    mobilePose: { pos: [-44, 40, -54], target: [0, 0, 0], fov: 46, follow: 1 },
    params: { ...base, speed: 20, fog: 0.0055, sway: 0.6 },
  },
  {
    id: "network",
    pose: { pos: [-30, 190, 240], target: [-24, 0, 4], fov: 34, follow: 0 },
    mobilePose: { pos: [10, 260, 200], target: [10, 0, -34], fov: 46, follow: 0 },
    params: { ...base, speed: 26, fog: 0.0024, road: 0, map: 1, dark: 1, exposure: 1.05, sway: 0.25 },
  },
  {
    id: "about",
    pose: { pos: [-31, 10.5, -33], target: [10, 6, 2], fov: 38, follow: 0 },
    mobilePose: { pos: [-38, 16, -44], target: [0, 2, 8], fov: 48, follow: 0 },
    params: { ...base, speed: 0, fog: 0.005, road: 0, terminal: 1, sway: 0.5 },
  },
  {
    id: "technology",
    pose: { pos: [8, 42, 25], target: [0, 0, -3], fov: 38, follow: 1 },
    mobilePose: { pos: [4, 62, 30], target: [0, 0, -2], fov: 48, follow: 1 },
    params: { ...base, speed: 18, fog: 0.007, hud: 1, sway: 0.6 },
  },
  {
    id: "contact",
    pose: { pos: [-5.5, 2.6, 34], target: [-9, 3.8, -40], fov: 36, follow: 1 },
    mobilePose: { pos: [3, 3, 42], target: [0, 3, -40], fov: 46, follow: 1 },
    params: { ...base, speed: 22, fog: 0.0085, lamps: 0, sway: 0.4 },
  },
];

/** Camera pose used while the intro plays (crane down onto the highway). */
export const INTRO_POSE: Pose = { pos: [-26, 30, -70], target: [0, 0, 10], fov: 40, follow: 1 };

export const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Which two scenes are blended at scroll coordinate s, and how far.
 * Scene i "holds" while s is in [i + 0.25, i + 0.75] (its text is pinned on screen) and transitions in between.
 */
export function sceneBlend(s: number) {
  const n = SCENES.length;
  const c = s - 0.5;
  if (c <= 0) return { a: 0, b: 0, t: 0 };
  if (c >= n - 1) return { a: n - 1, b: n - 1, t: 0 };
  const a = Math.floor(c);
  const t = smoothstep(0.25, 0.75, c - a);
  return { a, b: a + 1, t };
}

/** Weight of each scene for the current blend. */
export function sceneWeights(s: number, out: number[]) {
  const { a, b, t } = sceneBlend(s);
  out.fill(0);
  out[a] += 1 - t;
  out[b] += t;
  return out;
}

export function blendParams(s: number, out: SceneParams): SceneParams {
  const { a, b, t } = sceneBlend(s);
  const pa = SCENES[a].params;
  const pb = SCENES[b].params;
  for (const k of Object.keys(pa) as (keyof SceneParams)[]) out[k] = lerp(pa[k], pb[k], t);
  return out;
}

// ---------- truck slots per scene ----------
export type Role = "primary" | "secondary" | "extra1" | "extra2";
export interface Slot {
  x: number;
  z: number;
  vis: number;
}
const HIDE_BACK = (x: number): Slot => ({ x, z: 170, vis: 0 });
const HIDE_FWD = (x: number): Slot => ({ x, z: -320, vis: 0 });

export const SLOTS: Record<Role, Slot>[] = [
  // hero
  { primary: { x: 0, z: 0, vis: 1 }, secondary: HIDE_BACK(-3.6), extra1: HIDE_BACK(3.6), extra2: HIDE_BACK(-3.6) },
  // fleet
  { primary: { x: 0, z: 0, vis: 1 }, secondary: HIDE_BACK(-3.6), extra1: HIDE_BACK(3.6), extra2: HIDE_BACK(-3.6) },
  // services (convoy)
  {
    primary: { x: 0, z: 0, vis: 1 },
    secondary: { x: -3.6, z: -21, vis: 1 },
    extra1: { x: 3.6, z: -9, vis: 1 },
    extra2: { x: 3.6, z: 21, vis: 1 },
  },
  // network (all fall back out of view)
  { primary: HIDE_BACK(0), secondary: HIDE_BACK(-3.6), extra1: HIDE_BACK(3.6), extra2: HIDE_BACK(3.6) },
  // about / terminal: backed into the docks
  {
    primary: { x: 0, z: 2.2, vis: 1 },
    secondary: { x: -9.6, z: 2.2, vis: 1 },
    extra1: { x: 9.6, z: 2.2, vis: 1 },
    extra2: HIDE_BACK(19),
  },
  // technology
  { primary: { x: 0, z: 0, vis: 1 }, secondary: HIDE_FWD(-3.6), extra1: HIDE_FWD(3.6), extra2: HIDE_FWD(3.6) },
  // contact
  { primary: { x: 0, z: 0, vis: 1 }, secondary: HIDE_FWD(-3.6), extra1: HIDE_FWD(3.6), extra2: HIDE_FWD(3.6) },
];

/** Duration of the overtake sequence (seconds). */
export const OVERTAKE_DURATION = 6.4;

/** Lane positions used by the overtake sequence. */
export const LANE = { left: -3.6, centre: 0, right: 3.6 };
