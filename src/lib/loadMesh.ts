import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';
import { mapToPanels, weaveUV, type Garment } from './panels.ts';

/**
 * Loads a real garment mesh and forces it onto the project's UV contract.
 *
 * A sewn garment has shoulders, a set-in sleeve, a collar, and drape that a swept
 * tube cannot fake. The file supplies only its shape: its own UVs are one arbitrary
 * atlas, so panels.ts divides the surface and lays out new ones.
 */

/**
 * Flattens every mesh in the scene into one world-space, non-indexed triangle
 * soup. A file called a "lineup" may hold several garments, so the caller picks
 * one; here we just gather what a single object contains.
 */
function collect(root: THREE.Object3D): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  root.updateWorldMatrix(true, true);
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh);
  });
  return out;
}

function toWorldTriangles(meshes: THREE.Mesh[]): { pos: Float32Array; nrm: Float32Array } {
  const positions: number[] = [];
  const normals: number[] = [];
  const v = new THREE.Vector3();
  const nm = new THREE.Matrix3();

  for (const mesh of meshes) {
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    nm.getNormalMatrix(mesh.matrixWorld);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
      positions.push(v.x, v.y, v.z);
      if (n) {
        v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
        normals.push(v.x, v.y, v.z);
      }
    }
    if (g !== mesh.geometry) g.dispose();
  }
  return { pos: new Float32Array(positions), nrm: new Float32Array(normals) };
}

export type LoadedJersey = { geometry: THREE.BufferGeometry; meshes: number; triangles: number };

/** Null when the file is missing or unusable: the caller falls back to the generated mesh. */
export async function loadJerseyGLB(garment: Garment): Promise<LoadedJersey | null> {
  try {
    const gltf = await new GLTFLoader().loadAsync(garment.url);
    return buildLoadedJersey(gltf.scene, garment);
  } catch {
    return null;
  }
}

/** Split from the download so tests can run it on a parsed file. */
export function buildLoadedJersey(scene: THREE.Object3D, garment: Garment): LoadedJersey | null {
  const all = collect(scene);
  if (!all.length) return null;

  // A "lineup" file can hold several garments. Keep the largest by bounding-box
  // volume and drop the rest, rather than merging a rack of shirts into one blob.
  const size = new THREE.Vector3();
  const volume = (m: THREE.Mesh) => {
    new THREE.Box3().setFromObject(m).getSize(size);
    return size.x * size.y * size.z;
  };
  const chosen = all.reduce((best, m) => (volume(m) > volume(best) ? m : best));

  const { pos, nrm } = toWorldTriangles([chosen]);
  if (pos.length < 9 || nrm.length !== pos.length) return null;

  // Centre on the origin and scale to the height the garment's seams were measured at.
  const box = new THREE.Box3().setFromArray(pos);
  const c = box.getCenter(new THREE.Vector3());
  const height = box.max.y - box.min.y;
  if (height < 1e-6) return null;
  const scale = garment.height / height;
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] = (pos[i] - c.x) * scale;
    pos[i + 1] = (pos[i + 1] - c.y) * scale;
    pos[i + 2] = (pos[i + 2] - c.z) * scale;
  }

  const mapped = mapToPanels(pos, nrm, garment);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(mapped.position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(mapped.normal, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(mapped.uv, 2));
  geometry.setAttribute('uv1', new THREE.BufferAttribute(weaveUV(mapped.position, mapped.normal), 2));
  return { geometry, meshes: all.length, triangles: mapped.panel.length };
}
