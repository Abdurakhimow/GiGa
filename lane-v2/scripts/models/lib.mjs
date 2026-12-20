// Geometry helpers shared by the procedural model builders.
// Conventions: metres, Y up, vehicles face -Z (front of the truck is at negative Z), +X is the vehicle's right side.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/**
 * Collects geometry per material name, then merges each bucket into a single mesh.
 * Keeps draw calls low: one mesh per material per part.
 */
export class Parts {
  constructor() {
    /** @type {Map<string, THREE.BufferGeometry[]>} */
    this.buckets = new Map();
  }

  /** Add a geometry (already positioned) to a material bucket. Optional per-vertex colour. */
  add(material, geometry, color) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute("uv");
    g.deleteAttribute("uv1");
    if (color) {
      const c = new THREE.Color(color);
      const n = g.attributes.position.count;
      const arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        arr[i * 3] = c.r;
        arr[i * 3 + 1] = c.g;
        arr[i * 3 + 2] = c.b;
      }
      g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    }
    if (!this.buckets.has(material)) this.buckets.set(material, []);
    this.buckets.get(material).push(g);
    return this;
  }

  /** Merge another Parts instance into this one, applying a transform matrix. */
  absorb(other, matrix) {
    for (const [mat, list] of other.buckets) {
      for (const g of list) this.add(mat, matrix ? g.clone().applyMatrix4(matrix) : g.clone());
    }
    return this;
  }

  /** Build a THREE.Group with one mesh per material. */
  toGroup(name, materials) {
    const group = new THREE.Group();
    group.name = name;
    for (const [mat, list] of this.buckets) {
      const merged = mergeGeometries(list, false);
      if (!merged) throw new Error(`merge failed for ${name}/${mat}`);
      const indexed = mergeVertices(merged, 1e-4);
      indexed.computeBoundingBox();
      indexed.computeBoundingSphere();
      const mesh = new THREE.Mesh(indexed, materials.get(mat));
      mesh.name = `${name}__${mat}`;
      group.add(mesh);
    }
    return group;
  }
}

// ---------- primitive constructors (all return positioned BufferGeometry) ----------

/** Axis-aligned box from min/max corners. */
export function box(x0, y0, z0, x1, y1, z1) {
  const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}

/** Symmetric box centred on x = 0 (or at xc). */
export function sbox(w, y0, y1, z0, z1, xc = 0) {
  return box(xc - w / 2, y0, z0, xc + w / 2, y1, z1);
}

export function roundedBox(w, h, d, r, cx, cy, cz, segments = 3) {
  const g = new RoundedBoxGeometry(w, h, d, segments, r);
  g.translate(cx, cy, cz);
  return g;
}

/** Cylinder along an axis ('x' | 'y' | 'z'). */
export function cyl(r, len, axis, cx, cy, cz, seg = 20, rTop = r) {
  const g = new THREE.CylinderGeometry(rTop, r, len, seg, 1, false);
  if (axis === "x") g.rotateZ(Math.PI / 2);
  if (axis === "z") g.rotateX(Math.PI / 2);
  g.translate(cx, cy, cz);
  return g;
}

/**
 * Extrude a side profile (points in the Z/Y plane) across the X axis.
 * pts: [[z, y], ...]; width: extrusion along X, centred on xc.
 */
export function sideExtrude(pts, width, { xc = 0, bevel = 0, bevelSegments = 2, holes = [], curveSegments = 12 } = {}) {
  const shape = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([z, y]) => new THREE.Vector2(z, y))));
  const depth = Math.max(0.001, width - bevel * 2);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments,
    curveSegments,
  });
  // shape x -> world z, extrusion (0..depth) -> world x
  g.rotateY(-Math.PI / 2);
  g.translate(xc + depth / 2, 0, 0);
  return g;
}

/** Extrude a shape built with a callback (for arcs) across X. */
export function sideShapeExtrude(build, width, { xc = 0, bevel = 0, bevelSegments = 2, curveSegments = 24 } = {}) {
  const shape = new THREE.Shape();
  build(shape);
  const depth = Math.max(0.001, width - bevel * 2);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments,
    curveSegments,
  });
  g.rotateY(-Math.PI / 2);
  g.translate(xc + depth / 2, 0, 0);
  return g;
}

/** A thin panel (quad with thickness) between two points in the Z/Y plane, spanning width in X. */
export function slantPanel(z0, y0, z1, y1, width, thickness, xc = 0) {
  const len = Math.hypot(z1 - z0, y1 - y0);
  const g = new THREE.BoxGeometry(width, thickness, len);
  const angle = Math.atan2(y1 - y0, z1 - z0);
  g.rotateX(-angle);
  g.translate(xc, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}

/** Tyre built with a lathe so the sidewalls are rounded. Axis along X, centred at origin. */
export function tyre(radius, width, seg = 32) {
  const r0 = radius * 0.62; // bead
  const w = width / 2;
  const s = Math.min(0.06, width * 0.22);
  const pts = [
    [r0, -w + 0.01],
    [radius - s, -w],
    [radius - s * 0.25, -w + s * 0.35],
    [radius, -w + s],
    [radius, w - s],
    [radius - s * 0.25, w - s * 0.35],
    [radius - s, w],
    [r0, w - 0.01],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(pts, seg);
  g.rotateZ(Math.PI / 2);
  return g;
}

/** Rim / wheel disc. Axis along X. `side` = +1 if the outer face points to +X. */
export function rimParts(radius, width, side = 1, spokes = 10) {
  const parts = [];
  const w = width / 2;
  // dish
  const dish = new THREE.LatheGeometry(
    [
      [0.001, side * (w * 0.2)],
      [radius * 0.32, side * (w * 0.35)],
      [radius * 0.42, side * (w * 0.15)],
      [radius * 0.9, side * (w * 0.55)],
      [radius, side * (w * 0.85)],
      [radius * 1.0, -side * w * 0.9],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    28,
  );
  dish.rotateZ(Math.PI / 2);
  parts.push(dish);
  // hub cap
  const hub = new THREE.CylinderGeometry(radius * 0.2, radius * 0.26, w * 0.9, 16);
  hub.rotateZ(Math.PI / 2);
  hub.translate(side * w * 0.6, 0, 0);
  parts.push(hub);
  // lug ring / hand-hole pattern (raised bosses)
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const b = new THREE.BoxGeometry(w * 0.4, radius * 0.1, radius * 0.1);
    b.translate(side * w * 0.48, Math.cos(a) * radius * 0.33, Math.sin(a) * radius * 0.33);
    parts.push(b);
  }
  return parts;
}

export function matrix(px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0, s = 1) {
  const m = new THREE.Matrix4();
  m.compose(
    new THREE.Vector3(px, py, pz),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(s, s, s),
  );
  return m;
}

/** Standard material palette. Names matter: the site applies final shading by material name. */
export function createMaterials() {
  const m = new Map();
  const std = (name, color, opts = {}) => {
    const mat = new THREE.MeshStandardMaterial({ name, color, roughness: 0.5, metalness: 0.1, ...opts });
    m.set(name, mat);
  };
  std("paint_tractor", 0xe8ecf1, { metalness: 0.35, roughness: 0.32 });
  std("paint_tractor_b", 0x1d4fd1, { metalness: 0.55, roughness: 0.3 });
  std("paint_trailer", 0x0b1a33, { metalness: 0.4, roughness: 0.38 });
  std("paint_accent", 0x1e6bff, { metalness: 0.5, roughness: 0.3 });
  std("chrome", 0xdfe3e8, { metalness: 1, roughness: 0.12 });
  std("alloy", 0xb9c0c8, { metalness: 0.9, roughness: 0.28 });
  std("metal_dark", 0x1a1e24, { metalness: 0.6, roughness: 0.55 });
  std("deck", 0x3a4048, { metalness: 0.75, roughness: 0.42 });
  std("plastic_black", 0x0c0e11, { metalness: 0.1, roughness: 0.6 });
  std("rubber", 0x111214, { metalness: 0, roughness: 0.92 });
  std("glass", 0x0b1220, { metalness: 0.9, roughness: 0.06 });
  std("light_head", 0xffffff, { emissive: 0xfff3dd, emissiveIntensity: 1 });
  std("light_tail", 0x330000, { emissive: 0xff2020, emissiveIntensity: 1 });
  std("light_marker", 0x332000, { emissive: 0xffa21a, emissiveIntensity: 1 });
  std("car_paint", 0xffffff, { metalness: 0.5, roughness: 0.3, vertexColors: true });
  std("brand", 0x0b1a33, { metalness: 0.2, roughness: 0.5 });
  return m;
}
