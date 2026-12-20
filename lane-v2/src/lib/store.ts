"use client";
import { create } from "zustand";
import type { VehicleId } from "./content";

export type Quality = "high" | "medium" | "low";

interface SiteState {
  /** Primary vehicle (hero + fleet scenes). Changing it triggers the overtake sequence. */
  vehicle: VehicleId;
  /** True while the overtake sequence runs; the selector is locked meanwhile. */
  switching: boolean;
  /** Vehicle highlighted in the capabilities (convoy) scene. */
  fleetSelected: VehicleId;
  /** Index of the section currently in view (scroll order). */
  section: number;
  /** Assets loaded and first frame rendered. */
  ready: boolean;
  /** Intro sequence finished (hero UI fully revealed). */
  introDone: boolean;
  quoteOpen: boolean;
  quoteMode: VehicleId;
  quality: Quality;
  /** The 3D scene is currently at night (network map): the overlay switches to light-on-dark. */
  sceneDark: boolean;
  reducedMotion: boolean;
  isMobile: boolean;
  setVehicle: (v: VehicleId) => void;
  setSwitching: (v: boolean) => void;
  setFleetSelected: (v: VehicleId) => void;
  setSection: (i: number) => void;
  setReady: () => void;
  setIntroDone: () => void;
  openQuote: (mode?: VehicleId) => void;
  closeQuote: () => void;
  setQuality: (q: Quality) => void;
  setSceneDark: (v: boolean) => void;
  setEnv: (e: { reducedMotion: boolean; isMobile: boolean }) => void;
}

export const useSite = create<SiteState>((set, get) => ({
  vehicle: "open",
  switching: false,
  fleetSelected: "open",
  section: 0,
  ready: false,
  introDone: false,
  quoteOpen: false,
  quoteMode: "open",
  quality: "high",
  sceneDark: false,
  reducedMotion: false,
  isMobile: false,
  setVehicle: (v) => {
    const s = get();
    if (s.switching || s.vehicle === v) return;
    set({ vehicle: v, switching: !s.reducedMotion });
  },
  setSwitching: (v) => set({ switching: v }),
  setFleetSelected: (v) => set({ fleetSelected: v }),
  setSection: (i) => get().section !== i && set({ section: i }),
  setReady: () => set({ ready: true }),
  setIntroDone: () => set({ introDone: true }),
  openQuote: (mode) => set({ quoteOpen: true, quoteMode: mode ?? get().vehicle }),
  closeQuote: () => set({ quoteOpen: false }),
  setQuality: (q) => set({ quality: q }),
  setSceneDark: (v) => get().sceneDark !== v && set({ sceneDark: v }),
  setEnv: (e) => set({ ...e, quality: e.isMobile ? "low" : get().quality }),
}));

/**
 * Per-frame values that must NOT trigger React renders. Written by scroll handlers and the 3D director,
 * read inside useFrame / GSAP callbacks.
 */
export const runtime = {
  /** Continuous scene coordinate: section index + progress through that section (0..7). */
  scroll: 0,
  /** 0..1 intro reveal (driven by GSAP after load). */
  intro: 0,
  /** Normalised pointer, -1..1. */
  pointer: { x: 0, y: 0 },
  /** Overtake sequence state. */
  overtake: { active: false, p: 1, from: "open" as VehicleId, to: "open" as VehicleId, lane: -3.6 },
  /** Hovered truck in the convoy scene (null = none). */
  hover: null as VehicleId | null,
};
