// Final shading for the vehicle models, applied by material name (see scripts/models/lib.mjs).
// Materials are created once and shared by every clone / instance.
import * as THREE from "three";
import { asset, COMPANY } from "@/lib/config";

const cache = new Map<string, THREE.Material>();

const glow = (r: number, g: number, b: number, k: number) => new THREE.Color(r * k, g * k, b * k);

function create(name: string, variant: string): THREE.Material {
  const dim = variant === "parked";
  switch (name) {
    case "paint_tractor":
      return new THREE.MeshPhysicalMaterial({ name, color: "#d3d9e1", metalness: 0.18, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.04 });
    case "paint_tractor_b":
      return new THREE.MeshPhysicalMaterial({ name, color: "#1b4fd8", metalness: 0.35, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 });
    case "paint_trailer":
      return new THREE.MeshPhysicalMaterial({ name, color: "#0d1f3f", metalness: 0.5, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.1 });
    case "paint_accent":
      return new THREE.MeshPhysicalMaterial({ name, color: "#1e6bff", metalness: 0.5, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 });
    case "chrome":
      return new THREE.MeshStandardMaterial({ name, color: "#f3f5f8", metalness: 1, roughness: 0.07 });
    case "alloy":
      return new THREE.MeshStandardMaterial({ name, color: "#c8cfd8", metalness: 1, roughness: 0.2 });
    case "metal_dark":
      return new THREE.MeshStandardMaterial({ name, color: "#15181d", metalness: 0.6, roughness: 0.55 });
    case "deck":
      return new THREE.MeshStandardMaterial({ name, color: "#2d333c", metalness: 0.8, roughness: 0.38 });
    case "plastic_black":
      return new THREE.MeshStandardMaterial({ name, color: "#0a0c0f", metalness: 0.1, roughness: 0.55 });
    case "rubber":
      return new THREE.MeshStandardMaterial({ name, color: "#0d0e10", metalness: 0, roughness: 0.92 });
    case "glass":
      return new THREE.MeshPhysicalMaterial({ name, color: "#04070d", metalness: 0.3, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6 });
    case "light_head":
      return new THREE.MeshBasicMaterial({ name, color: dim ? glow(0.8, 0.82, 0.85, 0.35) : glow(1, 0.95, 0.86, 7), toneMapped: dim });
    case "light_tail":
      return new THREE.MeshBasicMaterial({ name, color: dim ? glow(0.35, 0.03, 0.03, 1) : glow(1, 0.07, 0.05, 4.5), toneMapped: dim });
    case "light_marker":
      return new THREE.MeshBasicMaterial({ name, color: dim ? glow(0.4, 0.22, 0.05, 1) : glow(1, 0.5, 0.08, 3.2), toneMapped: dim });
    case "car_paint":
      return new THREE.MeshPhysicalMaterial({ name, color: "#ffffff", vertexColors: true, metalness: 0.55, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06 });
    case "brand":
      return new THREE.MeshPhysicalMaterial({ name, map: brandTexture(), metalness: 0.25, roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.12 });
    default:
      return new THREE.MeshStandardMaterial({ name, color: "#808080" });
  }
}

export function getMaterial(name: string, variant = "default"): THREE.Material {
  const key = `${name}:${variant}`;
  let m = cache.get(key);
  if (!m) {
    m = create(name, variant);
    cache.set(key, m);
  }
  return m;
}

/** Material name from a mesh exported as "<group>__<material>" or from the material itself. */
export const materialNameOf = (mesh: THREE.Mesh) => {
  const n = mesh.name.split("__")[1];
  return n || (mesh.material as THREE.Material).name;
};

// ---------- brand artwork for the enclosed trailer (drawn once on a canvas) ----------
let brandTex: THREE.CanvasTexture | null = null;

export function brandTexture() {
  if (brandTex) return brandTex;
  const W = 2048;
  const H = 316;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const paint = (logo?: HTMLImageElement) => {
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#0a1a36");
    bg.addColorStop(1, "#0e2550");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    // sweeping brand curve (echoes the logo swoosh)
    const sw = g.createLinearGradient(0, 0, W * 0.7, 0);
    sw.addColorStop(0, "#1e6bff");
    sw.addColorStop(0.8, "#5ba0ff");
    g.fillStyle = sw;
    g.beginPath();
    g.moveTo(0, H);
    g.bezierCurveTo(W * 0.18, H * 0.25, W * 0.5, H * 0.05, W * 0.78, H * 0.12);
    g.bezierCurveTo(W * 0.5, H * 0.22, W * 0.2, H * 0.6, W * 0.06, H);
    g.closePath();
    g.fill();
    // fine technical rule + text
    g.fillStyle = "rgba(139,184,255,0.55)";
    g.fillRect(W * 0.52, H * 0.78, W * 0.44, 2);
    g.font = "500 26px ui-monospace, SFMono-Regular, Menlo, monospace";
    g.fillStyle = "rgba(223,234,248,0.85)";
    g.textAlign = "right";
    g.fillText(`ENCLOSED AUTO TRANSPORT   ·   USDOT ${COMPANY.usdot}`, W * 0.96, H * 0.9);
    if (logo) {
      const lw = W * 0.4;
      const lh = (lw * 300) / 1545;
      g.drawImage(logo, W * 0.56, H * 0.2, lw, lh);
    }
    if (brandTex) brandTex.needsUpdate = true;
  };
  paint();
  brandTex = new THREE.CanvasTexture(c);
  brandTex.colorSpace = THREE.SRGBColorSpace;
  brandTex.anisotropy = 8;
  const img = new Image();
  img.onload = () => paint(img);
  img.src = asset("/brand/veron-logo.svg");
  return brandTex;
}

/**
 * Convert a (possibly quantized) mesh geometry to plain Float32 attributes with a transform baked in.
 * Needed before instancing meshes from meshopt/quantized GLBs.
 */
export function bakeGeometry(src: THREE.BufferGeometry, matrix: THREE.Matrix4) {
  const out = new THREE.BufferGeometry();
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(matrix);
  const v = new THREE.Vector3();
  for (const name of ["position", "normal", "color"]) {
    const a = src.getAttribute(name) as THREE.BufferAttribute | undefined;
    if (!a) continue;
    const arr = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) {
      v.set(a.getX(i), a.getY(i), a.getZ(i));
      if (name === "position") v.applyMatrix4(matrix);
      if (name === "normal") v.applyMatrix3(normalMatrix).normalize();
      arr[i * 3] = v.x;
      arr[i * 3 + 1] = v.y;
      arr[i * 3 + 2] = v.z;
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, 3));
  }
  if (src.index) out.setIndex(Array.from(src.index.array as ArrayLike<number>));
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}
