// Passenger cars carried on the trailers and parked in the terminal yard.
// Origin at ground level, centre of the car, facing -Z.
import * as THREE from "three";
import { Parts, sideShapeExtrude, sideExtrude, tyre, cyl, box } from "./lib.mjs";

const PROFILES = {
  sedan: {
    length: 4.7,
    width: 1.84,
    wheelR: 0.34,
    wheelbase: 2.85,
    // body side silhouette, front at negative z
    body: (L) => [
      [-L / 2, 0.42],
      [-L / 2 - 0.03, 0.62],
      [-L / 2 + 0.08, 0.8],
      [-L / 2 + 0.95, 0.93],
      [-0.75, 1.0],
      [1.25, 1.03],
      [L / 2 - 0.25, 0.98],
      [L / 2 + 0.02, 0.86],
      [L / 2, 0.42],
    ],
    cabin: [
      [-0.85, 0.97],
      [-0.12, 1.42],
      [0.95, 1.44],
      [1.72, 1.0],
    ],
    roof: [
      [-0.1, 1.405],
      [0.94, 1.425],
    ],
  },
  suv: {
    length: 4.85,
    width: 1.95,
    wheelR: 0.38,
    wheelbase: 2.9,
    body: (L) => [
      [-L / 2, 0.48],
      [-L / 2 - 0.02, 0.75],
      [-L / 2 + 0.1, 1.0],
      [-L / 2 + 1.05, 1.1],
      [-0.65, 1.15],
      [L / 2 - 0.1, 1.16],
      [L / 2 + 0.02, 1.0],
      [L / 2, 0.48],
    ],
    cabin: [
      [-0.75, 1.12],
      [-0.1, 1.72],
      [2.18, 1.74],
      [2.38, 1.14],
    ],
    roof: [
      [-0.08, 1.69],
      [2.15, 1.71],
    ],
  },
  coupe: {
    length: 4.5,
    width: 1.9,
    wheelR: 0.35,
    wheelbase: 2.65,
    body: (L) => [
      [-L / 2, 0.36],
      [-L / 2 - 0.04, 0.55],
      [-L / 2 + 0.1, 0.7],
      [-L / 2 + 1.2, 0.86],
      [-0.55, 0.92],
      [1.05, 0.95],
      [L / 2 - 0.12, 0.9],
      [L / 2 + 0.03, 0.75],
      [L / 2, 0.36],
    ],
    cabin: [
      [-0.65, 0.9],
      [0.1, 1.27],
      [0.75, 1.27],
      [1.85, 0.93],
    ],
    roof: [
      [0.12, 1.255],
      [0.74, 1.255],
    ],
  },
};

/** Build a car as Parts. `color` is baked as vertex colour on the shared car_paint material. */
export function buildCar(kind = "sedan", color = 0xffffff) {
  const p = PROFILES[kind];
  const parts = new Parts();
  const L = p.length;
  const W = p.width;
  const R = p.wheelR;
  const fz = -p.wheelbase / 2; // front axle z
  const rz = p.wheelbase / 2; // rear axle z
  const arch = R + 0.06;
  const outline = p.body(L);

  // Body with wheel arches cut out of the lower edge.
  const body = sideShapeExtrude(
    (s) => {
      // start front bottom, run along the bottom edge (front -> rear) cutting arches, then up and back along the top
      s.moveTo(outline[0][0], R + 0.08);
      s.lineTo(fz - arch, R + 0.08);
      s.absarc(fz, R, arch, Math.PI, 0, true);
      s.lineTo(rz - arch, R + 0.08);
      s.absarc(rz, R, arch, Math.PI, 0, true);
      s.lineTo(outline[outline.length - 1][0], R + 0.08);
      for (let i = outline.length - 1; i >= 0; i--) s.lineTo(outline[i][0], outline[i][1]);
    },
    W,
    { bevel: 0.07, bevelSegments: 2, curveSegments: 10 },
  );
  parts.add("car_paint", body, color);

  // Glasshouse (dark tinted, reads as windows from every angle).
  parts.add("glass", sideExtrude(p.cabin, W - 0.22, { bevel: 0.05 }));
  // Roof skin in body colour.
  const [r0, r1] = p.roof;
  parts.add("car_paint", sideExtrude([[r0[0], r0[1]], [r1[0], r1[1]], [r1[0] - 0.05, r1[1] + 0.05], [r0[0] + 0.05, r0[1] + 0.05]], W - 0.3, { bevel: 0.03 }), color);

  // Lower trim / sills.
  parts.add("plastic_black", box(-W / 2 + 0.02, R - 0.02, fz + arch, W / 2 - 0.02, R + 0.1, rz - arch));

  // Lights.
  const frontZ = outline[0][0] - 0.02;
  const rearZ = outline[outline.length - 1][0] + 0.02;
  const lightY = kind === "suv" ? 0.95 : 0.75;
  for (const sx of [-1, 1]) {
    parts.add("light_head", box(sx * (W / 2 - 0.38), lightY - 0.05, frontZ - 0.01, sx * (W / 2 - 0.08), lightY + 0.05, frontZ + 0.12));
    parts.add("light_tail", box(sx * (W / 2 - 0.42), lightY + 0.02, rearZ - 0.12, sx * (W / 2 - 0.06), lightY + 0.1, rearZ + 0.01));
  }

  // Wheels (static on carried cars).
  for (const z of [fz, rz]) {
    for (const sx of [-1, 1]) {
      const t = tyre(R, 0.24, 16);
      t.translate(sx * (W / 2 - 0.16), R, z);
      parts.add("rubber", t);
      parts.add("alloy", cyl(R * 0.62, 0.05, "x", sx * (W / 2 - 0.05), R, z, 12));
    }
  }
  return parts;
}

export const CAR_KINDS = Object.keys(PROFILES);
export const carLength = (kind) => PROFILES[kind].length;

/** A standalone car group (for the yard instancing source). */
export function carGroup(kind, materials) {
  return buildCar(kind, 0xffffff).toGroup(`car_${kind}`, materials);
}

export { THREE };
