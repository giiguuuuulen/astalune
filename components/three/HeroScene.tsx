"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { pointer, useDream } from "@/lib/store";
import { Ground, Mountains, PaperScraps, Settlement } from "./Landscape";
import { Owl } from "./Owl";
import { PALETTE, mulberry32 } from "./util";

// Camera journey across the four landing sections:
// owl close-up → over the gers → past the ovoo → rising toward the moon.
const PATH = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 2.4, 11),
  new THREE.Vector3(-1.5, 4.4, 1),
  new THREE.Vector3(-1.5, 4.4, -7),
  new THREE.Vector3(2.5, 4.2, -19),
  new THREE.Vector3(0, 15, -42),
]);
const LOOK = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 3.2, -30),
  new THREE.Vector3(-6, 2, -20),
  new THREE.Vector3(-8, 1.6, -22),
  new THREE.Vector3(7, 1.5, -27),
  new THREE.Vector3(30, 40, -140),
]);

const pos = new THREE.Vector3();
const look = new THREE.Vector3();
const currentLook = new THREE.Vector3(0, 3.2, -30);

function CameraRig() {
  const t = useRef(0);
  useFrame(({ camera }, delta) => {
    const goal = useDream.getState().progress;
    t.current = THREE.MathUtils.damp(t.current, goal, 3, delta);
    PATH.getPoint(t.current, pos);
    LOOK.getPoint(t.current, look);
    pos.x += pointer.x * 0.35;
    pos.y += pointer.y * 0.2;
    camera.position.lerp(pos, 1 - Math.exp(-delta * 6));
    currentLook.lerp(look, 1 - Math.exp(-delta * 6));
    camera.lookAt(currentLook);
  });
  return null;
}

/** Pale moon plus ink-dot "stars" that come out as you rise at the end. */
function Sky() {
  const stars = useRef<THREE.PointsMaterial>(null);
  const geometry = useMemo(() => {
    const rand = mulberry32(99);
    const arr = new Float32Array(500 * 3);
    for (let i = 0; i < 500; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = rand() * Math.PI * 0.42;
      const r = 160;
      arr[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
      arr[i * 3 + 1] = Math.cos(phi) * r * 0.7 + 10;
      arr[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r - 60;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, []);

  useFrame(() => {
    const p = useDream.getState().progress;
    if (stars.current) stars.current.opacity = THREE.MathUtils.smoothstep(p, 0.55, 0.95) * 0.8;
  });

  return (
    <group>
      <mesh position={[30, 40, -140]}>
        <circleGeometry args={[9, 40]} />
        <meshBasicMaterial color={PALETTE.moon} fog={false} transparent opacity={0.85} />
      </mesh>
      <mesh position={[30, 40, -141]}>
        <circleGeometry args={[13, 40]} />
        <meshBasicMaterial color={PALETTE.paper} fog={false} transparent opacity={0.5} />
      </mesh>
      <points geometry={geometry}>
        <pointsMaterial
          ref={stars}
          color={PALETTE.ink}
          size={0.9}
          sizeAttenuation
          transparent
          opacity={0}
          fog={false}
          depthWrite={false}
        />
      </points>
    </group>
  );
}

export default function HeroScene() {
  return (
    <div className="fixed inset-0 h-dvh w-screen" aria-hidden>
      <Canvas
        dpr={[1, 1.75]}
        camera={{ fov: 50, near: 0.1, far: 400, position: [0, 2.4, 11] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[PALETTE.paper]} />
        <fog attach="fog" args={[PALETTE.paper, 14, 150]} />
        <hemisphereLight args={["#fff8e6", "#8e866f", 1.6]} />
        <directionalLight position={[-20, 30, 10]} intensity={1.4} color="#fff2d6" />
        <CameraRig />
        <Sky />
        <Mountains />
        <Ground />
        <Settlement />
        <PaperScraps />
        <Owl position={[0.4, 0.6, 6.6]} />
      </Canvas>
    </div>
  );
}
