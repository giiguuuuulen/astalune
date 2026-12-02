"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PALETTE, mulberry32, ridgeGeometry } from "./util";

const RIDGES = [
  { z: -150, width: 620, height: 30, seed: 3, color: "#a69d84", y: 0 },
  { z: -105, width: 480, height: 18, seed: 11, color: "#9b927a", y: -1 },
  { z: -70, width: 340, height: 9, seed: 27, color: "#8e866f", y: -1.5 },
];

export function Mountains() {
  const geos = useMemo(() => RIDGES.map((r) => ridgeGeometry({ ...r, segments: 46 })), []);
  return (
    <group>
      {RIDGES.map((r, i) => (
        <mesh key={r.seed} geometry={geos[i]} position={[0, r.y, r.z]}>
          <meshBasicMaterial vertexColors side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

/** Wide steppe floor with a slow, water-like swell. */
export function Ground() {
  const ref = useRef<THREE.Mesh>(null);
  const { geometry, base } = useMemo(() => {
    const g = new THREE.PlaneGeometry(420, 420, 90, 90);
    g.rotateX(-Math.PI / 2);
    return { geometry: g, base: Float32Array.from(g.attributes.position.array) };
  }, []);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    const pos = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3];
      const z = base[i * 3 + 2];
      pos.setY(i, Math.sin(x * 0.11 + t * 0.6) * 0.18 + Math.sin(z * 0.17 + t * 0.4) * 0.14);
    }
    pos.needsUpdate = true;
  });

  return (
    <mesh ref={ref} geometry={geometry}>
      <meshLambertMaterial color={PALETTE.paperDeep} flatShading />
    </mesh>
  );
}

export function Ger({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.8, 0]}>
        <cylinderGeometry args={[2, 2.05, 1.6, 12]} />
        <meshLambertMaterial color={PALETTE.felt} flatShading />
      </mesh>
      <mesh position={[0, 1.15, 0]}>
        <cylinderGeometry args={[2.02, 2.02, 0.14, 12, 1, true]} />
        <meshLambertMaterial color={PALETTE.inkSoft} />
      </mesh>
      <mesh position={[0, 2.15, 0]}>
        <coneGeometry args={[2.25, 1.1, 12]} />
        <meshLambertMaterial color="#d6ccb0" flatShading />
      </mesh>
      <mesh position={[0, 2.75, 0]}>
        <cylinderGeometry args={[0.32, 0.32, 0.16, 8]} />
        <meshLambertMaterial color={PALETTE.inkSoft} />
      </mesh>
      <mesh position={[0, 0.55, 1.98]}>
        <boxGeometry args={[0.7, 1.1, 0.12]} />
        <meshLambertMaterial color={PALETTE.moon} />
      </mesh>
    </group>
  );
}

/** Ovoo: a cairn of stones with a pole and a strip of cloth in the wind. */
function Ovoo({ position }: { position: [number, number, number] }) {
  const cloth = useRef<THREE.Mesh>(null);
  const stones = useMemo(() => {
    const rand = mulberry32(42);
    return Array.from({ length: 28 }, (_, i) => {
      const layer = Math.floor(i / 9);
      const angle = rand() * Math.PI * 2;
      const r = (1.7 - layer * 0.55) * (0.4 + rand() * 0.6);
      return {
        pos: [Math.cos(angle) * r, 0.25 + layer * 0.5, Math.sin(angle) * r] as [number, number, number],
        size: 0.35 + rand() * 0.25,
        rot: [rand() * 3, rand() * 3, rand() * 3] as [number, number, number],
      };
    });
  }, []);

  useFrame(({ clock }) => {
    if (cloth.current) cloth.current.rotation.y = 0.4 + Math.sin(clock.elapsedTime * 2.2) * 0.35;
  });

  return (
    <group position={position}>
      {stones.map((s, i) => (
        <mesh key={i} position={s.pos} rotation={s.rot}>
          <dodecahedronGeometry args={[s.size, 0]} />
          <meshLambertMaterial color={i % 3 ? "#8f876f" : "#7c7562"} flatShading />
        </mesh>
      ))}
      <mesh position={[0, 2.4, 0]}>
        <cylinderGeometry args={[0.07, 0.09, 4.2, 6]} />
        <meshLambertMaterial color={PALETTE.inkSoft} />
      </mesh>
      <mesh ref={cloth} position={[0, 3.9, 0]}>
        <planeGeometry args={[1.6, 0.35]} />
        <meshLambertMaterial color={PALETTE.moon} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function Settlement() {
  return (
    <group>
      <Ger position={[-9, 0, -18]} />
      <Ger position={[-15, 0, -31]} scale={0.9} />
      <Ger position={[14, 0, -52]} scale={1.1} />
      <Ovoo position={[7, 0, -27]} />
    </group>
  );
}

/** Scraps of paper drifting through the air, like torn pages of a dream journal. */
export function PaperScraps() {
  const group = useRef<THREE.Group>(null);
  const scraps = useMemo(() => {
    const rand = mulberry32(7);
    return Array.from({ length: 18 }, () => ({
      pos: new THREE.Vector3((rand() - 0.5) * 26, 1.5 + rand() * 7, 6 - rand() * 50),
      spin: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(1.4),
      speed: 0.3 + rand() * 0.6,
      phase: rand() * Math.PI * 2,
      size: 0.35 + rand() * 0.35,
    }));
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    group.current?.children.forEach((child, i) => {
      const s = scraps[i];
      child.position.set(
        s.pos.x + Math.sin(t * s.speed + s.phase) * 1.2,
        s.pos.y + Math.sin(t * s.speed * 1.3 + s.phase) * 0.6,
        s.pos.z + Math.cos(t * s.speed * 0.7 + s.phase) * 0.8,
      );
      child.rotation.x += s.spin.x * delta;
      child.rotation.y += s.spin.y * delta;
      child.rotation.z += s.spin.z * delta;
    });
  });

  return (
    <group ref={group}>
      {scraps.map((s, i) => (
        <mesh key={i} scale={[s.size, s.size * 0.7, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshLambertMaterial color={i % 4 ? "#8a826b" : PALETTE.moon} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}
