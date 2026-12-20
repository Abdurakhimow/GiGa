// Car-carrier trailers: open two-level carrier and fully enclosed carrier.
// Same coordinate frame as the tractor (they are assembled in place).
import { Parts, box, sbox, cyl, sideExtrude, roundedBox, matrix } from "./lib.mjs";
import { buildCar, carLength } from "./cars.mjs";
import { wheelParts, TRACTOR } from "./tractor.mjs";

export const TRAILER = {
  FRONT: -4.4,
  REAR: 12.4,
  AXLES: [8.1, 9.4],
  WIDTH: 2.59,
};

const CAR_COLORS = [0xf2f4f7, 0x1a1c20, 0x9aa3ad, 0x8e1b22, 0x2b5fd9, 0x3b4048, 0xd9cfbf, 0x0f3d2e];

/** Two-level open car carrier loaded with 7 cars. */
export function buildOpenTrailer() {
  const p = new Parts();
  const F = TRAILER.FRONT;
  const Rr = TRAILER.REAR;
  const half = TRAILER.WIDTH / 2 - 0.08;

  // Lower deck heights: drop deck at the front, raised over the axles at the rear.
  const lowFront = 0.78;
  const lowRear = 1.22;
  const upper = 2.58;

  // Gooseneck (sits over the fifth wheel)
  p.add("metal_dark", sbox(1.9, 1.2, 1.55, F, -1.3));
  p.add("paint_accent", sbox(2.0, 1.55, 1.62, F, -1.3));

  for (const sx of [-1, 1]) {
    const x = sx * half;
    // lower side rails
    p.add("deck", box(x - 0.07, lowFront - 0.16, -1.3, x + 0.07, lowFront, 5.6));
    p.add("deck", box(x - 0.07, lowRear - 0.16, 6.6, x + 0.07, lowRear, Rr));
    p.add("deck", sideExtrude([[5.6, lowFront - 0.16], [6.6, lowRear - 0.16], [6.6, lowRear], [5.6, lowFront]], 0.14, { xc: x }));
    // upper rails (gently sloping at the front)
    p.add("deck", sideExtrude([[F + 0.1, upper - 0.38], [0.5, upper - 0.12], [Rr, upper - 0.12], [Rr, upper], [0.5, upper], [F + 0.1, upper - 0.26]], 0.14, { xc: x }));
    // vertical posts + diagonal braces
    const posts = [F + 0.2, -1.3, 1.6, 4.4, 6.6, 9.0, 11.2, Rr - 0.1];
    for (const z of posts) {
      const yb = z < -1.3 ? 1.55 : z < 5.6 ? lowFront : lowRear;
      const yt = z < 0.5 ? upper - 0.3 : upper - 0.12;
      p.add("deck", box(x - 0.06, yb, z - 0.06, x + 0.06, yt, z + 0.06));
    }
    // hydraulic rams (chrome) for the deck lift
    for (const [z0, z1] of [[-0.9, 1.2], [4.8, 6.2], [9.6, 11.0]]) {
      const yb = z0 < 5.6 ? lowFront + 0.1 : lowRear + 0.1;
      const len = Math.hypot(z1 - z0, upper - 0.2 - yb);
      const ang = Math.atan2(upper - 0.2 - yb, z1 - z0);
      const g = cyl(0.045, len, "z", 0, 0, 0, 10);
      g.applyMatrix4(matrix(x - sx * 0.1, (yb + upper - 0.2) / 2, (z0 + z1) / 2, -ang, 0, 0));
      p.add("chrome", g);
    }
    // wheel tracks on both decks
    const tx = sx * 0.76;
    p.add("metal_dark", box(tx - 0.24, lowFront - 0.04, -1.3, tx + 0.24, lowFront, 5.6));
    p.add("metal_dark", box(tx - 0.24, lowRear - 0.04, 6.6, tx + 0.24, lowRear, Rr));
    p.add("metal_dark", sideExtrude([[5.6, lowFront - 0.04], [6.6, lowRear - 0.04], [6.6, lowRear], [5.6, lowFront]], 0.48, { xc: tx }));
    p.add("metal_dark", sideExtrude([[F + 0.3, upper - 0.38], [0.5, upper - 0.16], [Rr, upper - 0.16], [Rr, upper - 0.12], [0.5, upper - 0.12], [F + 0.3, upper - 0.34]], 0.48, { xc: tx }));
    // rear lights + side markers
    p.add("light_tail", box(x - 0.1, 0.72, Rr - 0.02, x + 0.1, 0.92, Rr + 0.04));
    p.add("light_tail", box(x - 0.08, upper - 0.08, Rr - 0.02, x + 0.08, upper, Rr + 0.04));
    for (const z of [0, 4, 8, 11.8]) p.add("light_marker", box(x + sx * 0.07, upper - 0.1, z - 0.05, x + sx * 0.09, upper - 0.04, z + 0.05));
  }
  // cross members (every ~1.2 m) under each deck
  for (let z = -1.0; z < Rr; z += 1.25) {
    const y = z < 5.6 ? lowFront - 0.14 : z < 6.6 ? lowFront + 0.2 : lowRear - 0.14;
    p.add("metal_dark", sbox(half * 2, y, y + 0.08, z - 0.05, z + 0.05));
  }
  for (let z = F + 0.6; z < Rr; z += 1.6) {
    const y = z < 0.5 ? upper - 0.36 + ((z - F) / (0.5 - F)) * 0.22 : upper - 0.14;
    p.add("metal_dark", sbox(half * 2, y - 0.06, y, z - 0.04, z + 0.04));
  }
  // axle beams / suspension + ICC rear bumper
  for (const z of TRAILER.AXLES) p.add("metal_dark", sbox(2.0, 0.42, 0.62, z - 0.12, z + 0.12));
  p.add("metal_dark", sbox(1.2, 0.62, lowRear - 0.14, 7.4, 10.1));
  p.add("paint_accent", sbox(2.3, 0.5, 0.62, Rr - 0.1, Rr + 0.02));
  // mud flaps
  for (const sx of [-1, 1]) p.add("rubber", box(sx * 0.75, 0.22, 10.15, sx * 1.25, 1.0, 10.19));

  // ---- cargo: 3 cars on the lower deck, 4 on the upper deck ----
  const load = [
    // [kind, z, y, pitch]
    ["suv", 1.9, lowFront, 0],
    ["sedan", 6.35, (lowFront + lowRear) / 2 + 0.06, -0.09],
    ["coupe", 10.3, lowRear, 0],
    ["sedan", -2.05, upper - 0.25, 0.07],
    ["suv", 2.75, upper - 0.1, 0],
    ["sedan", 7.6, upper - 0.1, 0],
    ["coupe", 11.8, upper - 0.18, -0.05],
  ];
  load.forEach(([kind, z, y, pitch], i) => {
    const car = buildCar(kind, CAR_COLORS[i % CAR_COLORS.length]);
    p.absorb(car, matrix(0, y, z, pitch, 0, 0));
  });

  return p;
}

/** Fully enclosed car carrier box trailer. */
export function buildEnclosedTrailer() {
  const p = new Parts();
  const F = TRAILER.FRONT;
  const Rr = TRAILER.REAR;
  const W = TRAILER.WIDTH;
  const floor = 1.24;
  const top = 4.05;

  // main box with rounded front edges
  p.add("paint_trailer", roundedBox(W, top - floor, Rr - F, 0.12, 0, (top + floor) / 2, (F + Rr) / 2, 4));
  // roof cap & bottom rails (accent)
  p.add("paint_accent", sbox(W + 0.04, floor - 0.02, floor + 0.12, F + 0.2, Rr - 0.05));
  p.add("alloy", sbox(W + 0.02, top - 0.04, top + 0.02, F + 0.25, Rr - 0.05));
  // rear door frame + split doors
  p.add("alloy", sbox(W + 0.03, floor, top, Rr - 0.06, Rr + 0.04));
  p.add("paint_trailer", sbox(W - 0.22, floor + 0.12, top - 0.12, Rr + 0.02, Rr + 0.06));
  p.add("plastic_black", sbox(0.03, floor + 0.12, top - 0.12, Rr + 0.05, Rr + 0.08));
  for (const sx of [-1, 1]) {
    for (const y of [floor + 0.6, (floor + top) / 2, top - 0.6]) {
      p.add("chrome", box(sx * 0.62 - 0.03, y - 0.04, Rr + 0.06, sx * 0.62 + 0.03, y + 0.04, Rr + 0.1));
    }
    // rear lights
    p.add("light_tail", box(sx * 1.1 - 0.12, 0.82, Rr + 0.02, sx * 1.1 + 0.12, 1.0, Rr + 0.06));
    p.add("light_tail", box(sx * 1.18 - 0.05, top - 0.2, Rr + 0.03, sx * 1.18 + 0.05, top - 0.08, Rr + 0.07));
    // side marker lights along the top edge
    for (let z = F + 1.2; z < Rr; z += 2.4) {
      p.add("light_marker", box(sx * (W / 2 + 0.005), top - 0.22, z - 0.05, sx * (W / 2 + 0.03), top - 0.14, z + 0.05));
    }
    // aerodynamic side skirts between the landing gear and the axles
    p.add("plastic_black", box(sx * (W / 2 - 0.06), 0.42, 0.6, sx * (W / 2 - 0.02), floor - 0.02, 7.3));
    // landing gear legs
    p.add("metal_dark", box(sx * 0.9 - 0.06, 0.35, -0.2, sx * 0.9 + 0.06, floor, -0.08));
    p.add("metal_dark", box(sx * 0.9 - 0.15, 0.3, -0.26, sx * 0.9 + 0.15, 0.36, -0.02));
    // side door for loading (seam lines)
    p.add("plastic_black", box(sx * (W / 2 + 0.002), floor + 0.25, -1.62, sx * (W / 2 + 0.012), top - 0.5, -1.58));
    p.add("plastic_black", box(sx * (W / 2 + 0.002), floor + 0.25, -0.02, sx * (W / 2 + 0.012), top - 0.5, 0.02));
    p.add("plastic_black", box(sx * (W / 2 + 0.002), top - 0.52, -1.6, sx * (W / 2 + 0.012), top - 0.48, 0.0));
    // mud flaps
    p.add("rubber", box(sx * 0.75, 0.22, 10.15, sx * 1.25, 1.0, 10.19));
  }
  // under-structure
  p.add("metal_dark", sbox(1.2, 0.62, floor, 7.4, 10.1));
  for (const z of TRAILER.AXLES) p.add("metal_dark", sbox(2.0, 0.42, 0.62, z - 0.12, z + 0.12));
  p.add("metal_dark", sbox(1.6, floor - 0.1, floor, F + 0.2, Rr - 0.2));
  // rear ICC bumper
  p.add("paint_accent", sbox(2.3, 0.5, 0.62, Rr - 0.15, Rr - 0.03));
  return p;
}

/** Brand panels for the enclosed trailer sides (receive the logo texture at runtime). */
export function brandPanels() {
  const F = TRAILER.FRONT;
  const Rr = TRAILER.REAR;
  const W = TRAILER.WIDTH;
  return [
    { name: "brand_panel_L", side: -1, x: -(W / 2 + 0.012), z0: F + 0.5, z1: Rr - 0.5, y0: 1.42, y1: 3.85 },
    { name: "brand_panel_R", side: 1, x: W / 2 + 0.012, z0: F + 0.5, z1: Rr - 0.5, y0: 1.42, y1: 3.85 },
  ];
}

export function trailerWheels() {
  const R = TRACTOR.WHEEL_R - 0.02;
  const list = [];
  for (const sx of [-1, 1]) {
    for (const [i, z] of TRAILER.AXLES.entries()) {
      list.push({ name: `wheel_trailer${i}_${sx > 0 ? "R" : "L"}`, pos: [sx * 0.98, R, z], parts: wheelParts(R, sx, true) });
    }
  }
  return list;
}

export { carLength };
