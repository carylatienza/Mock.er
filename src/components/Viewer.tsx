'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';

import { JERSEY, buildJersey } from '@/lib/jersey';
import { TEX_SIZE, drawComposite, makeFabricNormal, type CompositeOpts } from '@/lib/texture';
import { azimuthOf, isBackVisible } from '@/lib/backVisible';
import { EXPORT_SIZE, captioned, exportName, savePNG } from '@/lib/exportImage';
import { PRESETS, type Preset } from '@/lib/presets';
import { loadJerseyGLB, type LoadedJersey } from '@/lib/loadMesh';
import { TEE } from '@/lib/panels';

const CAM_DIST = 3.1;
const CAM_HEIGHT = 0.35;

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

function cameraFor(azimuthDeg: number) {
  const a = (azimuthDeg * Math.PI) / 180;
  return new THREE.Vector3(Math.sin(a) * CAM_DIST, CAM_HEIGHT, Math.cos(a) * CAM_DIST);
}

type SceneProps = {
  composite: CompositeOpts;
  handleRef: React.RefObject<ViewerHandle | null>;
  onBackVisible: (visible: boolean) => void;
};

function Scene({ composite, handleRef, onBackVisible }: SceneProps) {
  const { gl, scene, camera } = useThree();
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
    map.colorSpace = THREE.SRGBColorSpace;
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

    return { canvas, map, normalMap, material };
  }, [gl]);

  const panel = glb ? TEE_PANEL : FALLBACK_PANEL;

  // Width and height are fitted separately, so artwork of another shape would come
  // out stretched. A shirt cut slightly wider looks normal and a stretched number
  // does not, so the garment changes shape instead of the artwork.
  const aspect = composite.mode === 'wrap' ? composite.front?.aspect : null;
  const ratio = aspect ? aspect / (panel.w / panel.h) : 1;
  const fit = Math.sqrt(Math.min(MAX_FIT, Math.max(MIN_FIT, ratio)));
  const derived = composite.front !== null && composite.back === null;

  // Redraw the 2048² atlas only when the composite inputs actually change.
  // Flagging it every frame would re-upload 16MB to the GPU per tick.
  useEffect(() => {
    drawComposite(gfx.canvas, composite, panel);
    // three.js needs an explicit re-upload flag; mutated in place by design.
    // eslint-disable-next-line react-hooks/immutability
    gfx.map.needsUpdate = true;
  }, [gfx, composite, panel]);

  // Counts finished renders on the canvas element, so scripts know when to look.
  const settle = useRef(0);
  useEffect(() => {
    if (glb !== undefined) settle.current = 2;
  }, [glb, composite]);
  useFrame((state) => {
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

  useEffect(() => {
    const ref = handleRef;
    ref.current = {
      goTo(preset) {
        camera.position.copy(cameraFor(PRESETS[preset]));
        camera.lookAt(0, 0, 0);
        controls.current?.update();
      },
      async exportPNG() {
        const size = gl.getSize(new THREE.Vector2());
        const pixelRatio = gl.getPixelRatio();
        const cam = camera as THREE.PerspectiveCamera;
        const aspect = cam.aspect;

        const angle = azimuthOf(cam.position);
        const labelled = derived && isBackVisible(angle);

        // Render and copy in one go: a frame later, the canvas holds the on-screen
        // view again, at whatever resolution the window happens to be.
        let picture: HTMLCanvasElement;
        try {
          gl.setPixelRatio(1);
          gl.setSize(EXPORT_SIZE, EXPORT_SIZE, false);
          cam.aspect = 1;
          cam.updateProjectionMatrix();
          gl.render(scene, cam);
          picture = captioned(gl.domElement, labelled);
        } finally {
          gl.setPixelRatio(pixelRatio);
          gl.setSize(size.x, size.y, false);
          cam.aspect = aspect;
          cam.updateProjectionMatrix();
          gl.render(scene, cam);
        }
        await savePNG(picture, exportName(angle, labelled));
      },
    };
    return () => {
      ref.current = null;
    };
  }, [camera, derived, gl, handleRef, scene]);

  const seenBack = useRef(false);
  useFrame(() => {
    const back = isBackVisible(azimuthOf(camera.position));
    if (back !== seenBack.current) {
      seenBack.current = back;
      onBackVisible(back);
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
        minDistance={1.6}
        maxDistance={6}
        target={[0, 0, 0]}
      />
    </>
  );
}

export default function Viewer({ composite, handleRef, onBackVisible }: SceneProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: cameraFor(PRESETS['3/4']).toArray(), fov: 35 }}
      // Required, or copying the canvas gives a blank image.
      // Neutral keeps hues true. The default film curve shifts brand colours.
      gl={{ preserveDrawingBuffer: true, antialias: true, toneMapping: THREE.NeutralToneMapping }}
      style={{ background: '#101013' }}
    >
      <Scene composite={composite} handleRef={handleRef} onBackVisible={onBackVisible} />
    </Canvas>
  );
}
