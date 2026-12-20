// Builds the procedural vehicle models and exports them as binary glTF (GLB) into public/models.
//   npm run models
//
// The GLB files open in Blender as-is. To swap in production models later, keep the same node names:
//   <truck>/tractor, <truck>/trailer (pivot at the kingpin), wheel_* groups (spin around local X),
//   brand_panel_L / brand_panel_R (receive the logo texture), and the material names listed in lib.mjs.
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createMaterials } from "./models/lib.mjs";
import { buildTractor, tractorWheels, TRACTOR } from "./models/tractor.mjs";
import { buildOpenTrailer, buildEnclosedTrailer, trailerWheels, brandPanels, TRAILER } from "./models/trailers.mjs";
import { carGroup, CAR_KINDS } from "./models/cars.mjs";

// --- Node polyfill: GLTFExporter reads Blobs through FileReader ---
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = buf;
      this.onloadend?.({ target: this });
      this.onload?.({ target: this });
    });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = `data:${blob.type || "application/octet-stream"};base64,${Buffer.from(buf).toString("base64")}`;
      this.onloadend?.({ target: this });
      this.onload?.({ target: this });
    });
  }
};

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(root, "public/models");
mkdirSync(outDir, { recursive: true });
const materials = createMaterials();

function wheelGroups(list) {
  return list.map(({ name, pos, parts }) => {
    const g = parts.toGroup(name, materials);
    g.position.set(...pos);
    return g;
  });
}

function buildTruck(kind) {
  const truck = new THREE.Group();
  truck.name = `${kind}_truck`;
  truck.userData = {
    kind,
    lengthM: TRAILER.REAR - TRACTOR.FRONT,
    kingpinZ: TRACTOR.FIFTH_WHEEL_Z,
  };

  // Tractor
  const tractorParts = buildTractor(kind === "open" ? { sleeper: "mid", paint: "paint_tractor" } : { sleeper: "high", paint: "paint_tractor_b" });
  const tractor = tractorParts.toGroup("tractor", materials);
  for (const w of wheelGroups(tractorWheels())) tractor.add(w);
  truck.add(tractor);

  // Trailer: pivot at the kingpin so the site can articulate it.
  const trailerParts = kind === "open" ? buildOpenTrailer() : buildEnclosedTrailer();
  const kp = TRACTOR.FIFTH_WHEEL_Z;
  const trailerBody = trailerParts.toGroup("trailer_body", materials);
  trailerBody.position.z = -kp;
  const trailer = new THREE.Group();
  trailer.name = "trailer";
  trailer.position.z = kp;
  trailer.add(trailerBody);
  for (const w of wheelGroups(trailerWheels())) {
    w.position.z -= kp;
    trailer.add(w);
  }
  if (kind === "enclosed") {
    for (const b of brandPanels()) {
      const geo = new THREE.PlaneGeometry(b.z1 - b.z0, b.y1 - b.y0);
      geo.rotateY(b.side > 0 ? Math.PI / 2 : -Math.PI / 2);
      const mesh = new THREE.Mesh(geo, materials.get("brand"));
      mesh.name = b.name;
      mesh.position.set(b.x, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2 - kp);
      trailer.add(mesh);
    }
  }
  truck.add(trailer);
  return truck;
}

function exportGLB(object, file) {
  return new Promise((res, rej) => {
    const scene = new THREE.Scene();
    scene.add(object);
    new GLTFExporter().parse(
      scene,
      (glb) => {
        const buf = Buffer.from(glb);
        writeFileSync(resolve(outDir, file), buf);
        let tris = 0;
        let meshes = 0;
        object.traverse((o) => {
          if (o.isMesh) {
            meshes++;
            tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
          }
        });
        console.log(`${file.padEnd(20)} ${(buf.length / 1024).toFixed(0).padStart(6)} KB  ${meshes} meshes  ${Math.round(tris)} tris`);
        res();
      },
      rej,
      { binary: true },
    );
  });
}

await exportGLB(buildTruck("open"), "open-truck.glb");
await exportGLB(buildTruck("enclosed"), "enclosed-truck.glb");

const cars = new THREE.Group();
cars.name = "cars";
CAR_KINDS.forEach((k, i) => {
  const g = carGroup(k, materials);
  g.position.x = i * 3;
  cars.add(g);
});
await exportGLB(cars, "cars.glb");
