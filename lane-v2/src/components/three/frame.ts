// Per-frame shared state for the 3D scene. Written by <Director/> (runs first), read by everything else.
import { SCENES, type SceneParams } from "@/lib/scenes";

export type TruckKey = "open" | "enclosed" | "open2" | "enclosed2";
export const TRUCK_KEYS: TruckKey[] = ["open", "enclosed", "open2", "enclosed2"];

export interface TruckState {
  x: number;
  z: number;
  yaw: number;
  trailerYaw: number;
  vis: number;
  visible: boolean;
  spin: number;
  groundSpeed: number;
}

const truck = (): TruckState => ({ x: 0, z: 0, yaw: 0, trailerYaw: 0, vis: 0, visible: false, spin: 0, groundSpeed: 0 });

export const frame = {
  time: 0,
  /** Smoothed scroll coordinate. */
  s: 0,
  a: 0,
  b: 0,
  t: 0,
  weights: new Array(SCENES.length).fill(0) as number[],
  params: { ...SCENES[0].params } as SceneParams,
  /** Current world speed (m/s), eased toward params.speed. */
  speed: 0,
  /** Distance travelled; drives the road "treadmill". */
  offset: 0,
  /** Point the follow-camera tracks (primary truck, blended during overtakes). */
  focus: { x: 0, z: 0 },
  trucks: {
    open: truck(),
    enclosed: truck(),
    open2: truck(),
    enclosed2: truck(),
  } as Record<TruckKey, TruckState>,
  /** Eased intro value 0..1. */
  intro: 0,
};
