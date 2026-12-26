'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';

import { JERSEY, buildJersey } from '@/lib/jersey';
import { TEX_SIZE, drawComposite, makeFabricNormal, type CompositeOpts, type PanelSize } from '@/lib/texture';
import { azimuthOf, isBackVisible } from '@/lib/backVisible';
import { EXPORT_SIZE, captioned, exportName, savePNG } from '@/lib/exportImage';
import { PRESETS, viewAt, type Preset } from '@/lib/presets';
import { loadJerseyGLB, type LoadedJersey } from '@/lib/loadMesh';
import { TEE } from '@/lib/panels';

const CAM_DIST = 3.1;
const CAM_HEIGHT = 0.35;
const FOV = 35;
const HALF_WIDTH = 0.72; // half of the widest jersey, sleeves included, plus a margin
const HALF_HEIGHT = 0.64; // half of the jersey's height, plus a margin
const BARS = 156; // px kept clear for the label above the jersey and the view bar below
const MOVE_MS = 300;

// Front panel size of each garment, in world units.
const TEE_PANEL = { w: TEE.bodyHalfWidth * 2, h: TEE.height };
const FALLBACK_PANEL = { w: JERSEY.chestRX * 2, h: JERSEY.shoulderY - JERSEY.hemY };

// How far the garment may change shape to match the artwork. Past this it stops
// looking like a jersey, so some distortion is accepted instead.
const MIN_FIT = 0.8;
const MAX_FIT = 1.25;

export type ViewerHandle = {
  goTo: (preset: Preset) => void;
  /** Rejects if the browser cannot make the image. */
  exportPNG: () => Promise<void>;
};

const HALF_VIEW = Math.tan((FOV * Math.PI) / 360) * CAM_DIST; // half the height in view at CAM_DIST

/** How much further back the camera goes so a small screen never crops or covers the jersey. */
function pullBack({ width, height }: { width: number; height: number }) {
  const h = Math.max(height, BARS + 80);
  return Math.max(1, (HALF_WIDTH / HALF_VIEW) * (h / Math.max(1, width)), (HALF_HEIGHT / HALF_VIEW) * (h / (h - BARS)));
}

function cameraFor(azimuthDeg: number, pull = 1) {
  const a = (azimuthDeg * Math.PI) / 180;
  return new THREE.Vector3(Math.sin(a) * CAM_DIST, CAM_HEIGHT, Math.cos(a) * CAM_DIST).multiplyScalar(pull);
}

const LEVEL = cameraFor(0).normalize().y;

/** three.js needs WebGL 2 and throws without it. */
function canRender3D() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext(); // browsers allow only a few at once
    return gl !== null;
  } catch {
    return false;
  }
}

function repaint(map: THREE.CanvasTexture, composite: CompositeOpts, panel: PanelSize) {
  drawComposite(map.image as HTMLCanvasElement, composite, panel);
  map.needsUpdate = true; // three.js sends it to the graphics card on the next draw
}

type SceneProps = {
  composite: CompositeOpts;
  handleRef: React.RefObject<ViewerHandle | null>;
  /** The preset in view, or null in between, and whether any of the back shows. */
  onLook: (view: Preset | null, backVisible: boolean) => void;
  onReady: () => void;
  /** The user took hold of the jersey. */
  onGrab: () => void;
};

function Scene({ composite, handleRef, onLook, onReady, onGrab }: SceneProps) {
  const { gl, scene, camera, size, invalidate } = useThree(); // frames are drawn on request: see frameloop below
  const controls = useRef<OrbitControlsImpl>(null);
  const panels = useMemo(() => buildJersey(), []);

  // A real garment mesh beats anything parametric for silhouette, so prefer one
  // if it is there. Absent (the default), fall back to the procedural panels
  // rather than rendering nothing.
  // Undefined while loading, null when there is no usable file.
  const [glb, setGlb] = useState<LoadedJersey | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    loadJerseyGLB(TEE).then((r) => {
      if (!alive) return;
      setGlb(r);
      if (!r) return;
      console.info(
        `[mock.er] loaded ${TEE.url} — ${r.triangles} triangles from ${r.meshes} mesh(es); UVs re-projected onto the panel contract.`,
      );
    });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => () => glb?.geometry.dispose(), [glb]);

  // three.js resources are imperative and long-lived: created once, mutated in
  // place, disposed on unmount. Grouping them keeps that lifecycle in one spot.
  const gfx = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = TEX_SIZE;

    const map = new THREE.CanvasTexture(canvas);
    // Sent as plain values and converted to linear light in the shader (see `defines`
    // below). Marked as sRGB, the browser converts all 4 million pixels itself, which
    // drops dragging a colour from about 40 frames a second to 6.
    map.colorSpace = THREE.NoColorSpace;
    map.anisotropy = gl.capabilities.getMaxAnisotropy();

    const normalMap = new THREE.CanvasTexture(makeFabricNormal());
    normalMap.colorSpace = THREE.NoColorSpace;
    normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
    // The weave has its own UVs in world units. Ten tiles per unit is fine enough
    // to read as cloth, and coarse enough not to moire into ribbing on screen.
    normalMap.channel = 1;
    normalMap.repeat.set(10, 10);

    const material = new THREE.MeshStandardMaterial({
      map,
      normalMap,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughness: 0.72,
      metalness: 0,
      // The tube is open at neck, hem and armholes, so backfaces are visible.
      side: THREE.DoubleSide,
    });

    // three.js has this switch for video, which has the same problem.
    material.defines = { ...material.defines, DECODE_VIDEO_TEXTURE: '' };

    return { map, normalMap, material };
  }, [gl]);

  const panel = glb ? TEE_PANEL : FALLBACK_PANEL;

  // Width and height are fitted separately, so artwork of another shape would come
  // out stretched. A shirt cut slightly wider looks normal and a stretched number
  // does not, so the garment changes shape instead of the artwork.
  const shape = composite.mode === 'wrap' ? composite.front?.aspect : null;
  const ratio = shape ? shape / (panel.w / panel.h) : 1;
  const fit = Math.sqrt(Math.min(MAX_FIT, Math.max(MIN_FIT, ratio)));
  const derived = composite.front !== null && composite.back === null;

  // Repaint the 2048² texture only when something on it changed, and inside a frame:
  // several quick changes then cost one repaint, and never add to an interface update.
  const stale = useRef(true);
  useEffect(() => {
    stale.current = true;
    invalidate();
  }, [gfx, composite, panel, invalidate]);
  useFrame(() => {
    if (!stale.current) return;
    stale.current = false;
    repaint(gfx.map, composite, panel);
  });

  // Counts finished renders on the canvas element, so scripts know when to look.
  const settle = useRef(0);
  useEffect(() => {
    if (glb !== undefined) settle.current = 2;
    invalidate();
  }, [glb, composite, invalidate]);
  useEffect(() => {
    if (glb !== undefined) onReady();
  }, [glb, onReady]);
  useFrame((state) => {
    if (settle.current > 1) invalidate();
    if (settle.current > 0 && --settle.current === 0) {
      const { dataset } = state.gl.domElement;
      dataset.revision = String(Number(dataset.revision ?? 0) + 1);
    }
  });

  useEffect(
    () => () => {
      gfx.map.dispose();
      gfx.normalMap.dispose();
      gfx.material.dispose();
      Object.values(panels).forEach((g) => g.dispose());
    },
    [gfx, panels],
  );

  // Keep the jersey the same apparent size when the window changes shape.
  const pull = pullBack(size);
  const pulled = useRef(1);
  useEffect(() => {
    camera.position.multiplyScalar(pull / pulled.current);
    pulled.current = pull;
    invalidate();
  }, [camera, pull, invalidate]);

  type Move = { view: Preset; from: THREE.Spherical; to: THREE.Spherical; start: number };
  const move = useRef<Move | null>(null);
  /** Goes around the jersey, never through it. `done` runs from 0 to 1. */
  const place = useCallback((m: Move, done: number) => {
    const eased = 1 - (1 - done) ** 3;
    const turn = THREE.MathUtils.euclideanModulo(m.to.theta - m.from.theta + Math.PI, Math.PI * 2) - Math.PI;
    camera.position.setFromSphericalCoords(
      THREE.MathUtils.lerp(m.from.radius, m.to.radius, eased),
      THREE.MathUtils.lerp(m.from.phi, m.to.phi, eased),
      m.from.theta + turn * eased,
    );
    camera.lookAt(0, 0, 0);
    if (done >= 1) move.current = null;
  }, [camera]);
  useFrame(() => {
    const m = move.current;
    if (!m) return;
    place(m, Math.min(1, (performance.now() - m.start) / MOVE_MS));
    invalidate(); // once more after arriving, so the shadow and controls catch up
  });

  useEffect(() => {
    const ref = handleRef;
    ref.current = {
      goTo(preset) {
        const orbit = controls.current;
        if (orbit) {
          // An update without damping drops any spin left over from a drag, which
          // would otherwise push the camera past the preset.
          orbit.enableDamping = false;
          orbit.update();
          orbit.enableDamping = true;
        }
        move.current = {
          view: preset,
          from: new THREE.Spherical().setFromVector3(camera.position),
          to: new THREE.Spherical().setFromVector3(cameraFor(PRESETS[preset], pull)),
          start: performance.now(),
        };
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) place(move.current, 1);
        invalidate();
      },
      async exportPNG() {
        if (move.current) place(move.current, 1); // never save a half-finished turn
        const size = gl.getSize(new THREE.Vector2());
        const pixelRatio = gl.getPixelRatio();
        const cam = camera as THREE.PerspectiveCamera;
        const onScreen = cam.aspect;

        const angle = azimuthOf(cam.position);
        const labelled = derived && isBackVisible(angle);

        // Render and copy in one go: a frame later, the canvas holds the on-screen
        // view again, at whatever resolution the window happens to be.
        let picture: HTMLCanvasElement;
        try {
          gl.setPixelRatio(1);
          gl.setSize(EXPORT_SIZE, EXPORT_SIZE, false);
          cam.aspect = 1;
          cam.position.divideScalar(pull); // same framing from a phone as from a desktop
          cam.updateProjectionMatrix();
          gl.render(scene, cam);
          picture = captioned(gl.domElement, labelled);
        } finally {
          gl.setPixelRatio(pixelRatio);
          gl.setSize(size.x, size.y, false);
          cam.aspect = onScreen;
          cam.position.multiplyScalar(pull);
          cam.updateProjectionMatrix();
          gl.render(scene, cam);
        }
        await savePNG(picture, exportName(angle, labelled));
      },
    };
    return () => {
      ref.current = null;
    };
  }, [camera, derived, gl, handleRef, invalidate, place, pull, scene]);

  // Read from the camera itself, so the interface cannot claim a view it is not showing.
  const looked = useRef('');
  useFrame(() => {
    const angle = azimuthOf(camera.position);
    const level = Math.abs(camera.position.y / camera.position.length() - LEVEL) < 0.02;
    const view = move.current?.view ?? (level ? viewAt(angle) : null);
    const back = isBackVisible(angle);
    if (looked.current !== `${view} ${back}`) {
      looked.current = `${view} ${back}`;
      onLook(view, back);
    }
  });

  return (
    <>
      {/* Tuned with the `chart` fixture so colours on the flat of the chest and back
          stay close to the artwork: white 244 renders at about 236, and hues stay
          within 2 degrees. Measure again after changing any light.
          No HDRI: drei's <Environment preset> fetches
          from a CDN at runtime, which breaks the client-only guarantee. */}
      <ambientLight intensity={0.3} />
      <hemisphereLight args={['#ffffff', '#b8b8b8', 0.75]} />
      {/* normalBias stops the garment shadowing itself in diagonal stripes. */}
      <directionalLight position={[2.4, 3.4, 4.4]} intensity={2.95} castShadow shadow-normalBias={0.03} />
      <directionalLight position={[-4, 1, 3]} intensity={0.9} />
      <directionalLight position={[0, 2, -5]} intensity={2.2} />

      <group scale={[fit, 1 / fit, fit]}>
        {glb && <mesh geometry={glb.geometry} material={gfx.material} castShadow receiveShadow />}
        {glb === null &&
          Object.entries(panels).map(([name, geometry]) => (
            <mesh key={name} geometry={geometry} material={gfx.material} castShadow receiveShadow />
          ))}
        {/* The garment is hollow, which would leave a bright hole in the middle of its
            shadow. This lid faces down, where the shadow is
            drawn from. It is invisible, but the shadow pass still sees it. */}
        <mesh position={[0, -panel.h / 2 + 0.01, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[panel.w * 0.45, panel.w * 0.3, 1]}>
          <circleGeometry args={[1, 32]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
        </mesh>
      </group>

      <ContactShadows position={[0, -panel.h / 2 / fit - 0.1, 0]} opacity={0.35} scale={4} blur={2.4} far={1.2} />
      <OrbitControls
        ref={controls}
        enableDamping
        dampingFactor={0.08}
        // Panning would move the pivot, and the back could show without its label.
        enablePan={false}
        minDistance={1.6}
        maxDistance={8}
        target={[0, 0, 0]}
        onStart={() => {
          move.current = null;
          onGrab();
        }}
      />
    </>
  );
}

export default function Viewer({ onUnsupported, ...scene }: SceneProps & { onUnsupported: () => void }) {
  const [supported] = useState(canRender3D);
  useEffect(() => {
    if (!supported) onUnsupported();
  }, [supported, onUnsupported]);
  if (!supported) return null;

  return (
    <Canvas
      shadows
      // A still jersey costs nothing: battery and fan noise matter on laptops and phones.
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ position: cameraFor(PRESETS['3/4']).toArray(), fov: FOV }}
      // Required, or copying the canvas gives a blank image.
      // Neutral keeps hues true. The default film curve shifts brand colours.
      gl={{ preserveDrawingBuffer: true, antialias: true, toneMapping: THREE.NeutralToneMapping }}
    >
      <Scene {...scene} />
    </Canvas>
  );
}
