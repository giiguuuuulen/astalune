"use client";

import { useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { AssetKey } from "@/lib/scene/assets";
import { Ger } from "../Landscape";
import { useStyle } from "./style";

/**
 * One low-poly, flat-shaded component per catalog asset. Everything stands on
 * y = 0 and faces +z (toward the default camera), roughly at real-world size
 * in metres. Built from primitives so no model files are needed yet; each can
 * later be swapped for a Blender GLB with the same key.
 */

function Mat({ c, basic, side }: { c: string; basic?: boolean; side?: THREE.Side }) {
  return basic ? <meshBasicMaterial color={c} side={side} /> : <meshLambertMaterial color={c} flatShading side={side} />;
}

function Person({ h = 1 }: { h?: number }) {
  const s = useStyle();
  return (
    <group scale={h}>
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.2, 0.3, 1.2, 6]} />
        <Mat c={s.ink} />
      </mesh>
      <mesh position={[0, 1.78, 0]}>
        <icosahedronGeometry args={[0.23, 0]} />
        <Mat c={s.ink} />
      </mesh>
      {[-0.11, 0.11].map((x) => (
        <mesh key={x} position={[x, 0.19, 0]}>
          <boxGeometry args={[0.12, 0.38, 0.14]} />
          <Mat c={s.ink} />
        </mesh>
      ))}
    </group>
  );
}

function Crowd() {
  const spots: [number, number, number][] = [
    [0, 0, 0],
    [-0.9, 0, -0.5],
    [0.85, 0, -0.4],
    [-0.4, 0, -1.3],
    [0.5, 0, -1.4],
  ];
  return (
    <group>
      {spots.map((p, i) => (
        <group key={i} position={p}>
          <Person h={0.85 + (i % 3) * 0.08} />
        </group>
      ))}
    </group>
  );
}

function SmallOwl() {
  const s = useStyle();
  return (
    <group>
      <mesh position={[0, 0.45, 0]} scale={[1, 1.3, 0.9]}>
        <icosahedronGeometry args={[0.35, 0]} />
        <Mat c={s.ink} />
      </mesh>
      <mesh position={[0, 0.98, 0]}>
        <icosahedronGeometry args={[0.28, 0]} />
        <Mat c={s.ink} />
      </mesh>
      {[-1, 1].map((d) => (
        <group key={d}>
          <mesh position={[d * 0.18, 1.22, 0]} rotation={[0, 0, -d * 0.4]}>
            <coneGeometry args={[0.07, 0.2, 4]} />
            <Mat c={s.ink} />
          </mesh>
          <mesh position={[d * 0.11, 1.0, 0.26]}>
            <circleGeometry args={[0.08, 10]} />
            <Mat c={s.accent} basic />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Bird({ phase }: { phase: number }) {
  const s = useStyle();
  const left = useRef<THREE.Mesh>(null);
  const right = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const a = Math.sin(clock.elapsedTime * 7 + phase) * 0.7;
    if (left.current) left.current.rotation.z = a;
    if (right.current) right.current.rotation.z = -a;
  });
  return (
    <group>
      <mesh scale={[1.6, 0.55, 0.55]}>
        <icosahedronGeometry args={[0.22, 0]} />
        <Mat c={s.ink} />
      </mesh>
      <mesh ref={left} position={[0, 0.02, 0]}>
        <boxGeometry args={[0.25, 0.02, 0.9]} />
        <Mat c={s.ink} />
      </mesh>
      <mesh ref={right} position={[0, 0.02, 0]} rotation={[0, Math.PI, 0]}>
        <boxGeometry args={[0.25, 0.02, 0.9]} />
        <Mat c={s.ink} />
      </mesh>
    </group>
  );
}

function Fish({ big = false }: { big?: boolean }) {
  const s = useStyle();
  const k = big ? 4 : 1;
  return (
    <group scale={k} position={[0, big ? 1.4 : 0.5, 0]}>
      <mesh scale={[1.7, 0.7, 0.4]}>
        <icosahedronGeometry args={[0.4, 0]} />
        <Mat c={big ? s.soft : s.ink} />
      </mesh>
      <mesh position={[-0.78, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.3]}>
        <coneGeometry args={[0.3, 0.45, 4]} />
        <Mat c={big ? s.soft : s.ink} />
      </mesh>
      <mesh position={[0.4, 0.08, 0.15]}>
        <circleGeometry args={[0.05, 8]} />
        <Mat c={s.light} basic />
      </mesh>
    </group>
  );
}

type QuadOpts = { len: number; height: number; neck: number; humps?: number; ears?: boolean; color: string };

function Quadruped({ len, height, neck, humps = 0, ears = false, color }: QuadOpts) {
  const legH = height * 0.55;
  const bodyY = legH + height * 0.18;
  return (
    <group>
      <mesh position={[0, bodyY, 0]} scale={[len, height * 0.38, height * 0.32]}>
        <icosahedronGeometry args={[0.6, 0]} />
        <Mat c={color} />
      </mesh>
      <mesh position={[len * 0.5, bodyY + neck * 0.4, 0]} rotation={[0, 0, -0.55]}>
        <cylinderGeometry args={[height * 0.07, height * 0.11, neck, 5]} />
        <Mat c={color} />
      </mesh>
      <mesh position={[len * 0.5 + neck * 0.35, bodyY + neck * 0.78, 0]} scale={[1.5, 0.8, 0.8]}>
        <icosahedronGeometry args={[height * 0.13, 0]} />
        <Mat c={color} />
      </mesh>
      {ears &&
        [-1, 1].map((d) => (
          <mesh key={d} position={[len * 0.5 + neck * 0.3, bodyY + neck * 0.78 + height * 0.14, d * height * 0.06]}>
            <coneGeometry args={[height * 0.04, height * 0.14, 4]} />
            <Mat c={color} />
          </mesh>
        ))}
      {Array.from({ length: humps }, (_, i) => (
        <mesh key={i} position={[(i - (humps - 1) / 2) * len * 0.42, bodyY + height * 0.28, 0]}>
          <icosahedronGeometry args={[height * 0.17, 0]} />
          <Mat c={color} />
        </mesh>
      ))}
      {[
        [0.38, 0.13],
        [0.38, -0.13],
        [-0.38, 0.13],
        [-0.38, -0.13],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x * len, legH / 2, z * height]}>
          <cylinderGeometry args={[height * 0.035, height * 0.04, legH, 4]} />
          <Mat c={color} />
        </mesh>
      ))}
      <mesh position={[-len * 0.55, bodyY, 0]} rotation={[0, 0, 0.9]}>
        <coneGeometry args={[height * 0.04, height * 0.35, 4]} />
        <Mat c={color} />
      </mesh>
    </group>
  );
}

function Snake() {
  const s = useStyle();
  const geo = useMemo(() => {
    const pts = Array.from({ length: 14 }, (_, i) => new THREE.Vector3(i * 0.3 - 2, 0.1, Math.sin(i * 0.9) * 0.45));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.09, 5, false);
  }, []);
  return (
    <mesh geometry={geo}>
      <Mat c={s.ink} />
    </mesh>
  );
}

function Tree() {
  const s = useStyle();
  return (
    <group>
      <mesh position={[0, 0.8, 0]}>
        <cylinderGeometry args={[0.1, 0.17, 1.6, 5]} />
        <Mat c={s.soft} />
      </mesh>
      <mesh position={[0, 2.3, 0]} scale={[1, 1.1, 1]}>
        <icosahedronGeometry args={[1.05, 0]} />
        <Mat c={s.ink} />
      </mesh>
    </group>
  );
}

function Pine() {
  const s = useStyle();
  return (
    <group>
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.08, 0.12, 0.8, 5]} />
        <Mat c={s.soft} />
      </mesh>
      {[
        [1.0, 1.3],
        [0.8, 2.1],
        [0.55, 2.8],
      ].map(([r, y]) => (
        <mesh key={y} position={[0, y, 0]}>
          <coneGeometry args={[r, 1.3, 6]} />
          <Mat c={s.ink} />
        </mesh>
      ))}
    </group>
  );
}

function Flower() {
  const s = useStyle();
  return (
    <group>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.015, 0.02, 0.6, 4]} />
        <Mat c={s.soft} />
      </mesh>
      <mesh position={[0, 0.64, 0]} scale={[1, 0.5, 1]}>
        <icosahedronGeometry args={[0.13, 0]} />
        <Mat c={s.accent} />
      </mesh>
    </group>
  );
}

function Rock() {
  const s = useStyle();
  return (
    <mesh position={[0, 0.35, 0]} scale={[1.2, 0.75, 1]}>
      <dodecahedronGeometry args={[0.6, 0]} />
      <Mat c={s.stone} />
    </mesh>
  );
}

function Cloud() {
  const s = useStyle();
  const puffs: [number, number, number, number][] = [
    [0, 0, 0, 1.1],
    [1.1, -0.2, 0.1, 0.8],
    [-1.1, -0.25, 0, 0.85],
    [0.4, 0.45, -0.2, 0.7],
  ];
  return (
    <group>
      {puffs.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <icosahedronGeometry args={[r, 0]} />
          <Mat c={s.light} />
        </mesh>
      ))}
    </group>
  );
}

function House() {
  const s = useStyle();
  return (
    <group>
      <mesh position={[0, 1.1, 0]}>
        <boxGeometry args={[3, 2.2, 3]} />
        <Mat c={s.light} />
      </mesh>
      <mesh position={[0, 2.9, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[2.45, 1.4, 4]} />
        <Mat c={s.soft} />
      </mesh>
      <mesh position={[0.6, 0.6, 1.51]}>
        <boxGeometry args={[0.7, 1.2, 0.05]} />
        <Mat c={s.accent} />
      </mesh>
      <mesh position={[-0.7, 1.3, 1.51]}>
        <boxGeometry args={[0.6, 0.6, 0.05]} />
        <Mat c={s.ink} />
      </mesh>
    </group>
  );
}

function Tower() {
  const s = useStyle();
  return (
    <group>
      <mesh position={[0, 3.5, 0]}>
        <cylinderGeometry args={[0.9, 1.25, 7, 8]} />
        <Mat c={s.light} />
      </mesh>
      <mesh position={[0, 7.8, 0]}>
        <coneGeometry args={[1.3, 1.6, 8]} />
        <Mat c={s.soft} />
      </mesh>
      {[2.2, 4.4, 6.1].map((y) => (
        <mesh key={y} position={[0, y, 1.05 - y * 0.03]}>
          <boxGeometry args={[0.3, 0.55, 0.05]} />
          <Mat c={s.ink} />
        </mesh>
      ))}
    </group>
  );
}

function Door() {
  const s = useStyle();
  return (
    <group>
      {[-0.62, 0.62].map((x) => (
        <mesh key={x} position={[x, 1.2, 0]}>
          <boxGeometry args={[0.16, 2.4, 0.16]} />
          <Mat c={s.ink} />
        </mesh>
      ))}
      <mesh position={[0, 2.45, 0]}>
        <boxGeometry args={[1.4, 0.16, 0.16]} />
        <Mat c={s.ink} />
      </mesh>
      {/* glowing doorway behind the half-open door */}
      <mesh position={[0, 1.18, -0.02]}>
        <planeGeometry args={[1.08, 2.3]} />
        <Mat c="#f4ecd2" basic />
      </mesh>
      <group position={[-0.54, 1.15, 0.02]} rotation={[0, -0.75, 0]}>
        <mesh position={[0.53, 0, 0]}>
          <boxGeometry args={[1.06, 2.28, 0.06]} />
          <Mat c={s.accent} />
        </mesh>
      </group>
    </group>
  );
}

function Stairs() {
  const s = useStyle();
  return (
    <group>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[0, 0.14 + i * 0.28, -i * 0.42]}>
          <boxGeometry args={[1.6, 0.28, 0.44]} />
          <Mat c={i % 2 ? s.light : s.stone} />
        </mesh>
      ))}
    </group>
  );
}

function Bridge() {
  const s = useStyle();
  return (
    <group>
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[8, 0.25, 1.6]} />
        <Mat c={s.soft} />
      </mesh>
      {[-0.75, 0.75].map((z) => (
        <mesh key={z} position={[0, 1.75, z]}>
          <boxGeometry args={[8, 0.08, 0.08]} />
          <Mat c={s.ink} />
        </mesh>
      ))}
      {[-3.6, 3.6].map((x) => (
        <mesh key={x} position={[x, 0.6, 0]}>
          <boxGeometry args={[0.35, 1.2, 1.4]} />
          <Mat c={s.stone} />
        </mesh>
      ))}
    </group>
  );
}

function Boat() {
  const s = useStyle();
  const sail = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(0, 2.1);
    shape.lineTo(1.3, 0);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, []);
  return (
    <group>
      <mesh position={[0, 0.3, 0]} scale={[1, 1, 0.6]}>
        <cylinderGeometry args={[1.6, 1.1, 0.6, 6]} />
        <Mat c={s.soft} />
      </mesh>
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.04, 0.05, 2.4, 4]} />
        <Mat c={s.ink} />
      </mesh>
      <mesh geometry={sail} position={[0.05, 0.75, 0]}>
        <Mat c={s.light} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Car() {
  const s = useStyle();
  return (
    <group>
      <mesh position={[0, 0.6, 0]}>
        <boxGeometry args={[2.6, 0.6, 1.2]} />
        <Mat c={s.soft} />
      </mesh>
      <mesh position={[-0.15, 1.12, 0]}>
        <boxGeometry args={[1.4, 0.48, 1.08]} />
        <Mat c={s.light} />
      </mesh>
      {[
        [0.85, 0.6],
        [0.85, -0.6],
        [-0.85, 0.6],
        [-0.85, -0.6],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.3, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.2, 8]} />
          <Mat c={s.ink} />
        </mesh>
      ))}
    </group>
  );
}

function Key() {
  const s = useStyle();
  return (
    <group position={[0, 0.2, 0]}>
      <mesh position={[0, 1.55, 0]}>
        <torusGeometry args={[0.32, 0.08, 6, 12]} />
        <Mat c={s.accent} />
      </mesh>
      <mesh position={[0, 0.75, 0]}>
        <boxGeometry args={[0.12, 1.3, 0.1]} />
        <Mat c={s.accent} />
      </mesh>
      {[0.2, 0.42].map((y) => (
        <mesh key={y} position={[0.14, y, 0]}>
          <boxGeometry args={[0.2, 0.12, 0.1]} />
          <Mat c={s.accent} />
        </mesh>
      ))}
    </group>
  );
}

function Tooth() {
  return (
    <group>
      <mesh position={[0, 0.85, 0]} scale={[1, 0.85, 0.85]}>
        <icosahedronGeometry args={[0.36, 1]} />
        <Mat c="#efe8d4" />
      </mesh>
      {[-0.14, 0.14].map((x) => (
        <mesh key={x} position={[x, 0.4, 0]} rotation={[Math.PI, 0, x]}>
          <coneGeometry args={[0.12, 0.55, 5]} />
          <Mat c="#e4dcc4" />
        </mesh>
      ))}
    </group>
  );
}

function Clock() {
  const s = useStyle();
  const minute = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (minute.current) minute.current.rotation.z -= delta * 1.6;
  });
  return (
    <group position={[0, 1.1, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.6, 0.6, 0.1, 16]} />
        <Mat c="#efe8d4" />
      </mesh>
      <mesh>
        <torusGeometry args={[0.6, 0.06, 5, 16]} />
        <Mat c={s.ink} />
      </mesh>
      <mesh position={[0, 0.14, 0.07]}>
        <boxGeometry args={[0.05, 0.3, 0.02]} />
        <Mat c={s.ink} />
      </mesh>
      <group ref={minute} position={[0, 0, 0.08]}>
        <mesh position={[0, 0.22, 0]}>
          <boxGeometry args={[0.035, 0.45, 0.02]} />
          <Mat c={s.ink} />
        </mesh>
      </group>
    </group>
  );
}

function Mirror() {
  const s = useStyle();
  return (
    <group position={[0, 1.3, 0]}>
      <mesh scale={[1, 1.5, 1]}>
        <torusGeometry args={[0.55, 0.07, 5, 18]} />
        <Mat c={s.ink} />
      </mesh>
      <mesh scale={[1, 1.5, 1]}>
        <circleGeometry args={[0.55, 18]} />
        <Mat c="#eee8d6" basic />
      </mesh>
      <mesh position={[0, -1.05, 0]}>
        <boxGeometry args={[0.08, 0.5, 0.08]} />
        <Mat c={s.ink} />
      </mesh>
    </group>
  );
}

function Lamp() {
  const s = useStyle();
  return (
    <group>
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.04, 0.06, 2.2, 5]} />
        <Mat c={s.ink} />
      </mesh>
      <mesh position={[0, 2.3, 0]}>
        <icosahedronGeometry args={[0.24, 1]} />
        <Mat c={s.accent} basic />
      </mesh>
    </group>
  );
}

function Book() {
  const s = useStyle();
  return (
    <group position={[0, 0.06, 0]}>
      {[-1, 1].map((d) => (
        <group key={d} rotation={[0, 0, d * 0.28]}>
          <mesh position={[d * 0.46, 0, 0]}>
            <boxGeometry args={[0.92, 0.06, 1.2]} />
            <Mat c={s.soft} />
          </mesh>
          <mesh position={[d * 0.44, 0.05, 0]}>
            <boxGeometry args={[0.86, 0.05, 1.12]} />
            <Mat c="#efe8d4" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Star() {
  const s = useStyle();
  return (
    <mesh scale={[1, 1, 0.3]}>
      <octahedronGeometry args={[0.5, 0]} />
      <Mat c={s.accent} basic />
    </mesh>
  );
}

/** `seed` (0..1) desynchronises animated props such as flapping birds. */
export function Prop({ asset, seed = 0 }: { asset: AssetKey; seed?: number }): ReactNode {
  const s = useStyle();
  switch (asset) {
    case "person":
      return <Person />;
    case "child":
      return <Person h={0.6} />;
    case "crowd":
      return <Crowd />;
    case "owl":
      return <SmallOwl />;
    case "bird":
      return <Bird phase={seed * 10} />;
    case "fish":
      return <Fish />;
    case "whale":
      return <Fish big />;
    case "horse":
      return <Quadruped len={1.6} height={1.6} neck={0.9} color={s.ink} />;
    case "camel":
      return <Quadruped len={1.7} height={1.9} neck={1.2} humps={2} color={s.soft} />;
    case "dog":
      return <Quadruped len={0.7} height={0.6} neck={0.25} ears color={s.ink} />;
    case "wolf":
      return <Quadruped len={1.1} height={0.85} neck={0.35} ears color={s.ink} />;
    case "snake":
      return <Snake />;
    case "tree":
      return <Tree />;
    case "pine":
      return <Pine />;
    case "flower":
      return <Flower />;
    case "rock":
      return <Rock />;
    case "cloud":
      return <Cloud />;
    case "ger":
      return <Ger position={[0, 0, 0]} scale={0.8} />;
    case "house":
      return <House />;
    case "tower":
      return <Tower />;
    case "door":
      return <Door />;
    case "stairs":
      return <Stairs />;
    case "bridge":
      return <Bridge />;
    case "boat":
      return <Boat />;
    case "car":
      return <Car />;
    case "key":
      return <Key />;
    case "tooth":
      return <Tooth />;
    case "clock":
      return <Clock />;
    case "mirror":
      return <Mirror />;
    case "lamp":
      return <Lamp />;
    case "book":
      return <Book />;
    case "star":
      return <Star />;
  }
}
