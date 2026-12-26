"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  OrbitControls,
  useGLTF,
} from "@react-three/drei";
import * as THREE from "three";

export type CameraPreset = "front" | "threeQuarter" | "side" | "back";

export interface JerseyViewerHandle {
  exportPng: () => string | null;
  setCameraPreset: (preset: CameraPreset) => void;
}

interface JerseyViewerProps {
  textureCanvas: HTMLCanvasElement | null;
  onViewChange?: (view: CameraPreset | "free") => void;
}

const PRESET_POSITIONS: Record<CameraPreset, [number, number, number]> = {
  front: [0, 0.05, 2.4],
  threeQuarter: [1.6, 0.15, 1.6],
  side: [2.4, 0.05, 0],
  back: [0, 0.05, -2.4],
};

function JerseyMesh({ textureCanvas }: { textureCanvas: HTMLCanvasElement | null }) {
  const { scene } = useGLTF("/models/jersey.glb");
  const clone = useMemo(() => scene.clone(true), [scene]);
  const textureRef = useRef<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    if (!textureRef.current) {
      textureRef.current = new THREE.CanvasTexture(
        textureCanvas ?? document.createElement("canvas")
      );
      textureRef.current.colorSpace = THREE.SRGBColorSpace;
      textureRef.current.flipY = false;
      textureRef.current.anisotropy = 8;
    }

    if (textureCanvas) {
      textureRef.current.image = textureCanvas;
      textureRef.current.needsUpdate = true;
    }

    clone.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const mat of mats) {
          if (mat instanceof THREE.MeshStandardMaterial) {
            mat.map = textureRef.current;
            mat.color.set(0xffffff);
            mat.roughness = 0.88;
            mat.metalness = 0;
            mat.needsUpdate = true;
          }
        }
      }
    });
  }, [clone, textureCanvas]);

  return <primitive object={clone} scale={1.1} position={[0, -0.05, 0]} />;
}

function CameraRig({
  preset,
  onPresetDone,
}: {
  preset: CameraPreset | null;
  onPresetDone: () => void;
}) {
  const { camera } = useThree();
  const target = useRef(new THREE.Vector3(0, 0.05, 0));
  const animating = useRef(false);
  const fromPos = useRef(new THREE.Vector3());
  const toPos = useRef(new THREE.Vector3());
  const progress = useRef(0);

  useEffect(() => {
    if (!preset) return;
    fromPos.current.copy(camera.position);
    const [x, y, z] = PRESET_POSITIONS[preset];
    toPos.current.set(x, y, z);
    progress.current = 0;
    animating.current = true;
  }, [preset, camera]);

  useFrame((_, delta) => {
    if (!animating.current) return;
    progress.current = Math.min(1, progress.current + delta * 2.5);
    const t = 1 - Math.pow(1 - progress.current, 3);
    camera.position.lerpVectors(fromPos.current, toPos.current, t);
    camera.lookAt(target.current);
    if (progress.current >= 1) {
      animating.current = false;
      onPresetDone();
    }
  });

  return null;
}

function Scene({
  textureCanvas,
  preset,
  onPresetDone,
  lightBackground,
}: {
  textureCanvas: HTMLCanvasElement | null;
  preset: CameraPreset | null;
  onPresetDone: () => void;
  lightBackground?: boolean;
}) {
  return (
    <>
      <color attach="background" args={[lightBackground !== false ? "#fcfcfb" : "#121214"]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 2]} intensity={1.1} castShadow />
      <directionalLight position={[-2, 2, -3]} intensity={0.45} />
      <spotLight position={[0, 5, 0]} angle={0.4} penumbra={0.8} intensity={0.5} />

      <JerseyMesh textureCanvas={textureCanvas} />

      <ContactShadows
        position={[0, -0.82, 0]}
        opacity={0.25}
        scale={3}
        blur={2.5}
        far={1.2}
      />
      <Environment preset="studio" environmentIntensity={0.45} />

      <OrbitControls
        enablePan={false}
        minDistance={1.2}
        maxDistance={4}
        target={[0, 0.05, 0]}
        maxPolarAngle={Math.PI * 0.92}
      />

      <CameraRig preset={preset} onPresetDone={onPresetDone} />
    </>
  );
}

const JerseyViewer = forwardRef<JerseyViewerHandle, JerseyViewerProps>(
  function JerseyViewer({ textureCanvas, onViewChange }, ref) {
    const glRef = useRef<THREE.WebGLRenderer | null>(null);
    const [preset, setPreset] = useState<CameraPreset | null>(null);

    const exportPng = useCallback(() => {
      if (!glRef.current) return null;
      return glRef.current.domElement.toDataURL("image/png");
    }, []);

    const setCameraPreset = useCallback((p: CameraPreset) => {
      setPreset(p);
      onViewChange?.(p);
    }, [onViewChange]);

    useImperativeHandle(ref, () => ({ exportPng, setCameraPreset }), [
      exportPng,
      setCameraPreset,
    ]);

    return (
      <Canvas
        shadows
        camera={{ position: [1.6, 0.15, 1.6], fov: 38, near: 0.1, far: 50 }}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        onCreated={({ gl }) => {
          glRef.current = gl;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
        style={{ width: "100%", height: "100%" }}
      >
        <Scene
          textureCanvas={textureCanvas}
          preset={preset}
          onPresetDone={() => setPreset(null)}
        />
      </Canvas>
    );
  }
);

export default JerseyViewer;

useGLTF.preload("/models/jersey.glb");
