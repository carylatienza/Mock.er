/**
 * Generates a UV-unwrapped basketball jersey shell as jersey.glb
 * Panels: front, back, side-left, side-right mapped to a texture atlas.
 */
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { writeFileSync, mkdirSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

// GLTFExporter expects FileReader in some code paths (Node polyfill)
if (typeof globalThis.FileReader === "undefined") {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        this.onloadend?.();
      });
    }
  };
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../public/models/jersey.glb");

const ATLAS = {
  front: { u0: 0.25, u1: 0.5, v0: 0.1, v1: 0.9 },
  sideRight: { u0: 0.5, u1: 0.625, v0: 0.1, v1: 0.9 },
  back: { u0: 0.75, u1: 1.0, v0: 0.1, v1: 0.9 },
  sideLeft: { u0: 0.0, u1: 0.125, v0: 0.1, v1: 0.9 },
};

function panelGeometry(
  panel,
  arcStart,
  arcEnd,
  segments = 12,
  rows = 24
) {
  const { u0, u1, v0, v1 } = ATLAS[panel];
  const positions = [];
  const uvs = [];
  const indices = [];
  const normals = [];

  const topR = 0.42;
  const botR = 0.34;
  const height = 1.35;
  const yTop = height * 0.45;
  const yBot = -height * 0.55;

  for (let row = 0; row <= rows; row++) {
    const t = row / rows;
    const y = yTop + (yBot - yTop) * t;
    const r = topR + (botR - topR) * t;
    const neckPinch = 1 - Math.max(0, (y - yTop * 0.85) / (yTop * 0.25)) * 0.12;
    const radius = r * neckPinch;

    for (let col = 0; col <= segments; col++) {
      const s = col / segments;
      const angle = arcStart + (arcEnd - arcStart) * s;
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius;

      positions.push(x, y, z);
      uvs.push(u0 + (u1 - u0) * s, v1 + (v0 - v1) * t);

      const nx = Math.sin(angle);
      const nz = Math.cos(angle);
      normals.push(nx, 0, nz);
    }
  }

  const vertsPerRow = segments + 1;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < segments; col++) {
      const a = row * vertsPerRow + col;
      const b = a + 1;
      const c = a + vertsPerRow;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createJersey() {
  const group = new THREE.Group();
  group.name = "Jersey";

  const panels = [
    { name: "Front", key: "front", start: -Math.PI * 0.22, end: Math.PI * 0.22 },
    { name: "SideRight", key: "sideRight", start: Math.PI * 0.22, end: Math.PI * 0.38 },
    { name: "Back", key: "back", start: Math.PI * 0.38, end: Math.PI * 0.62 },
    { name: "SideLeft", key: "sideLeft", start: Math.PI * 0.62, end: Math.PI * 0.78 },
  ];

  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  for (const p of panels) {
    const mesh = new THREE.Mesh(panelGeometry(p.key, p.start, p.end), material.clone());
    mesh.name = p.name;
    group.add(mesh);
  }

  // Simple collar ring
  const collarGeo = new THREE.TorusGeometry(0.18, 0.025, 8, 24);
  const collar = new THREE.Mesh(collarGeo, material.clone());
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.58;
  collar.name = "Collar";
  group.add(collar);

  // Hem band
  const hemGeo = new THREE.TorusGeometry(0.36, 0.018, 8, 32);
  const hem = new THREE.Mesh(hemGeo, material.clone());
  hem.rotation.x = Math.PI / 2;
  hem.position.y = -0.74;
  hem.name = "Hem";
  group.add(hem);

  return group;
}

mkdirSync(dirname(OUT), { recursive: true });

const exporter = new GLTFExporter();
const jersey = createJersey();

exporter.parse(
  jersey,
  (gltf) => {
    writeFileSync(OUT, Buffer.from(gltf));
    console.log("Wrote", OUT);
  },
  (err) => {
    console.error(err);
    process.exit(1);
  },
  { binary: true }
);
