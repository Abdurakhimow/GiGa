// Conventional (long-nose) US-style tractor unit, generic design.
// Origin: ground level, x = 0. The truck faces -Z. Front bumper at z = FRONT.
import { Parts, box, sbox, cyl, sideExtrude, sideShapeExtrude, slantPanel, roundedBox, tyre, rimParts, matrix } from "./lib.mjs";
import * as THREE from "three";

export const TRACTOR = {
  FRONT: -11.9,
  FRONT_AXLE: -10.0,
  DRIVE_AXLES: [-3.35, -2.05],
  WHEEL_R: 0.53,
  FIFTH_WHEEL_Z: -2.7,
};

/**
 * @param {object} o
 * @param {'mid'|'high'} o.sleeper  roof style
 * @param {string} o.paint          material bucket for the cab paint
 */
export function buildTractor({ sleeper = "high", paint = "paint_tractor" } = {}) {
  const p = new Parts();
  const F = TRACTOR.FRONT;
  const fa = TRACTOR.FRONT_AXLE;
  const R = TRACTOR.WHEEL_R;

  // ---- chassis ----
  for (const sx of [-1, 1]) p.add("metal_dark", box(sx * 0.42 - 0.08, 0.72, F + 0.4, sx * 0.42 + 0.08, 1.02, -1.2));
  p.add("metal_dark", sbox(0.9, 0.78, 0.96, -1.5, -1.2)); // rear cross member
  // fifth wheel plate
  p.add("metal_dark", roundedBox(1.6, 0.14, 1.5, 0.05, 0, 1.12, TRACTOR.FIFTH_WHEEL_Z, 2));
  // deck plate behind the cab
  p.add("deck", sbox(2.0, 1.05, 1.1, -4.6, -3.95));

  // ---- bumper ----
  p.add("chrome", roundedBox(2.56, 0.42, 0.34, 0.1, 0, 0.66, F + 0.17, 3));
  p.add("plastic_black", sbox(2.2, 0.47, 0.57, F + 0.33, F + 0.62));

  // ---- hood (long nose) ----
  const hoodTop = 2.18;
  p.add(
    paint,
    sideExtrude(
      [
        [F + 0.42, 0.88],
        [F + 0.38, hoodTop - 0.12],
        [F + 0.52, hoodTop],
        [F + 1.4, hoodTop + 0.08],
        [-9.05, hoodTop + 0.24],
        [-9.05, 1.05],
        [F + 0.42, 1.05],
      ],
      1.92,
      { bevel: 0.08, bevelSegments: 3 },
    ),
  );
  // grille surround + grille
  p.add("chrome", roundedBox(1.36, 1.24, 0.12, 0.05, 0, 1.52, F + 0.34, 2));
  p.add("plastic_black", sbox(1.14, 1.0, 2.04, F + 0.26, F + 0.32));
  for (let i = 0; i < 9; i++) p.add("chrome", sbox(1.12, 1.07 + i * 0.11, 1.1 + i * 0.11, F + 0.24, F + 0.28));
  // front fenders with wheel arches
  for (const sx of [-1, 1]) {
    p.add(
      paint,
      sideShapeExtrude(
        (s) => {
          s.moveTo(F + 0.42, 0.62);
          s.lineTo(fa - R - 0.12, 0.62);
          s.absarc(fa, 0.58, R + 0.12, Math.PI, 0, true);
          s.lineTo(-8.75, 0.62);
          s.lineTo(-8.75, 1.18);
          s.lineTo(fa + 0.4, 1.36);
          s.lineTo(F + 0.75, 1.42);
          s.lineTo(F + 0.42, 1.28);
        },
        0.5,
        { xc: sx * 1.02, bevel: 0.06 },
      ),
    );
    // headlight cluster
    // on the fender nose, proud of its front face (z = F + 0.42)
    p.add("chrome", box(sx * 1.02 - 0.22, 0.98, F + 0.37, sx * 1.02 + 0.22, 1.24, F + 0.43));
    p.add("light_head", box(sx * 1.02 - 0.19, 1.02, F + 0.35, sx * 1.02 + 0.19, 1.2, F + 0.38));
    p.add("light_marker", box(sx * 1.3, 1.06, F + 0.5, sx * 1.33, 1.16, F + 0.66));
    // cab steps + fuel tank
    p.add("chrome", cyl(0.31, 1.55, "z", sx * 1.04, 0.82, -7.45, 22));
    p.add("metal_dark", box(sx * 0.82, 0.55, -8.35, sx * 1.36, 0.6, -6.6));
    // exhaust stacks
    p.add("chrome", cyl(0.085, 2.9, "y", sx * 1.28, 2.55, -6.72, 14));
    p.add("chrome", cyl(0.12, 0.9, "y", sx * 1.28, 1.55, -6.72, 14));
    // air cleaner
    p.add("chrome", cyl(0.2, 0.9, "y", sx * 1.24, 1.95, -8.95, 18));
    // mirrors
    p.add("metal_dark", cyl(0.02, 0.5, "x", sx * 1.42, 2.95, -8.9, 6));
    p.add("plastic_black", roundedBox(0.12, 0.48, 0.2, 0.03, sx * 1.66, 2.95, -8.9, 2));
    p.add("chrome", cyl(0.02, 0.6, "y", sx * 1.42, 2.95, -8.92, 6));
    // drive-axle fenders / mud flaps
    p.add("metal_dark", box(sx * 0.75, 1.0, -1.35, sx * 1.3, 1.08, -1.28));
    p.add("rubber", box(sx * 0.78, 0.25, -1.32, sx * 1.28, 1.0, -1.28));
    // quarter fender over drive tandem
    p.add("chrome", sideShapeExtrude((s) => {
      s.absarc(-3.35, 0.53, 0.7, Math.PI * 0.95, Math.PI * 0.55, true);
      s.lineTo(-3.35 + Math.cos(Math.PI * 0.55) * 0.62, 0.53 + Math.sin(Math.PI * 0.55) * 0.62);
      s.absarc(-3.35, 0.53, 0.62, Math.PI * 0.55, Math.PI * 0.95, false);
    }, 0.6, { xc: sx * 1.03, curveSegments: 10 }));
  }

  // ---- cab ----
  const cabTop = sleeper === "high" ? 3.3 : 3.22;
  p.add(
    paint,
    sideExtrude(
      [
        [-9.05, 1.05],
        [-9.05, hoodTop + 0.22],
        [-8.55, cabTop - 0.1],
        [-8.3, cabTop],
        [-6.85, cabTop + 0.02],
        [-6.85, 1.05],
      ],
      2.42,
      { bevel: 0.07, bevelSegments: 3 },
    ),
  );
  // windshield (two panes, centre post)
  for (const sx of [-1, 1]) {
    p.add("glass", slantPanel(-9.11, hoodTop + 0.32, -8.6, cabTop - 0.14, 1.02, 0.03, sx * 0.55));
  }
  // side windows
  for (const sx of [-1, 1]) {
    const g = sideExtrude(
      [
        [-8.95, 2.42],
        [-8.55, 3.05],
        [-7.55, 3.07],
        [-7.55, 2.42],
      ],
      0.03,
      { xc: sx * 1.245 },
    );
    p.add("glass", g);
    // door seam + handle
    p.add("plastic_black", box(sx * 1.24, 1.3, -7.42, sx * 1.26, 3.0, -7.39));
    p.add("chrome", box(sx * 1.24, 1.95, -7.75, sx * 1.27, 1.99, -7.55));
    // steps
    p.add("chrome", box(sx * 1.1, 1.02, -8.7, sx * 1.36, 1.06, -7.6));
  }
  // cab visor + roof marker lights
  p.add("plastic_black", slantPanel(-8.64, cabTop + 0.02, -8.92, cabTop - 0.02, 2.3, 0.04));
  for (let i = -2; i <= 2; i++) p.add("light_marker", box(i * 0.32 - 0.05, cabTop + 0.03, -8.36, i * 0.32 + 0.05, cabTop + 0.08, -8.28));

  // ---- sleeper ----
  if (sleeper === "high") {
    p.add(
      paint,
      sideExtrude(
        [
          [-6.95, 1.05],
          [-6.95, cabTop],
          [-6.2, 3.82],
          [-5.6, 3.95],
          [-4.6, 3.97],
          [-4.6, 1.05],
        ],
        2.46,
        { bevel: 0.08, bevelSegments: 3 },
      ),
    );
    // side fairings that bridge to the trailer
    for (const sx of [-1, 1]) {
      p.add(paint, sideExtrude([[-4.65, 1.4], [-4.65, 3.85], [-4.15, 3.75], [-4.15, 1.5]], 0.06, { xc: sx * 1.2 }));
      // sleeper window
      p.add("glass", sideExtrude([[-6.4, 2.7], [-6.4, 3.1], [-5.6, 3.1], [-5.6, 2.7]], 0.03, { xc: sx * 1.245 }));
    }
  } else {
    p.add(
      paint,
      sideExtrude(
        [
          [-6.95, 1.05],
          [-6.95, cabTop],
          [-6.6, cabTop + 0.12],
          [-5.2, cabTop + 0.14],
          [-5.2, 1.05],
        ],
        2.44,
        { bevel: 0.08, bevelSegments: 3 },
      ),
    );
    for (const sx of [-1, 1]) {
      p.add("glass", sideExtrude([[-6.5, 2.65], [-6.5, 3.0], [-5.75, 3.0], [-5.75, 2.65]], 0.03, { xc: sx * 1.24 }));
    }
  }
  // accent stripe along the cab sides
  for (const sx of [-1, 1]) p.add("paint_accent", box(sx * 1.235, 1.36, -9.0, sx * 1.255, 1.46, sleeper === "high" ? -4.65 : -5.25));

  return p;
}

/** Wheel groups for the tractor: returns [{name, position, parts}] (each spins around X). */
export function tractorWheels() {
  const R = TRACTOR.WHEEL_R;
  const list = [];
  for (const sx of [-1, 1]) {
    list.push({ name: `wheel_front_${sx > 0 ? "R" : "L"}`, pos: [sx * 1.04, R, TRACTOR.FRONT_AXLE], parts: wheelParts(R, sx, false) });
    for (const [i, z] of TRACTOR.DRIVE_AXLES.entries()) {
      list.push({ name: `wheel_drive${i}_${sx > 0 ? "R" : "L"}`, pos: [sx * 0.98, R, z], parts: wheelParts(R, sx, true) });
    }
  }
  return list;
}

/** One wheel station: single or dual tyres with polished rims. Centred at origin, axis X. */
export function wheelParts(R, side, dual) {
  const p = new Parts();
  const w = 0.3;
  if (dual) {
    for (const off of [-0.16, 0.16]) {
      const t = tyre(R, w, 30);
      t.translate(off, 0, 0);
      p.add("rubber", t);
    }
    for (const g of rimParts(R * 0.6, w, side)) p.add("alloy", g.translate(side * 0.16, 0, 0));
  } else {
    p.add("rubber", tyre(R, w, 30));
    for (const g of rimParts(R * 0.6, w, side)) p.add("alloy", g);
  }
  return p;
}

export { matrix, THREE };
