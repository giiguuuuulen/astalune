"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Beat, SceneObject } from "@/lib/scene/schema";
import { mulberry32, ridgeGeometry } from "../util";
import { Prop } from "./Props";
import { StyleContext, useStyle, viewState, type StationStyle } from "./style";

/** Is the camera at (or next to) this station? Off-screen stations skip per-frame work. */
const isNear = (index: number) => Math.abs(viewState.beat - index) < 1.5;

// ── Ground ──────────────────────────────────────────────────

type GroundProps = { index: number; amp: number; speed: number; freq: number; animated: boolean };

function Ground({ index, amp, speed, freq, animated }: GroundProps) {
  const s = useStyle();
  const ref = useRef<THREE.Mesh>(null);
  const { geometry, base } = useMemo(() => {
    const g = new THREE.PlaneGeometry(360, 360, 72, 72);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const base = Float32Array.from(pos.array);
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, Math.sin(base[i * 3] * freq) * amp + Math.sin(base[i * 3 + 2] * freq * 1.3) * amp * 0.7);
    }
    return { geometry: g, base };
  }, [amp, freq]);

  useFrame(({ clock }) => {
    if (!animated || !ref.current || !isNear(index)) return;
    const t = clock.elapsedTime * speed;
    const pos = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3];
      const z = base[i * 3 + 2];
      pos.setY(i, Math.sin(x * freq + t) * amp + Math.sin(z * freq * 1.3 + t * 0.7) * amp * 0.7);
    }
    pos.needsUpdate = true;
  });

  return (
    <mesh ref={ref} geometry={geometry}>
      <meshLambertMaterial color={s.ground} flatShading />
    </mesh>
  );
}

type RidgeLayer = { z: number; height: number; seed: number; darken: number };

const RIDGE_PRESETS: Record<"steppe" | "desert" | "mountains", (seed: number) => RidgeLayer[]> = {
  steppe: (seed) => [
    { z: -95, height: 16, seed: seed + 1, darken: 0.82 },
    { z: -65, height: 7, seed: seed + 2, darken: 0.88 },
  ],
  desert: (seed) => [{ z: -90, height: 9, seed: seed + 3, darken: 0.9 }],
  mountains: (seed) => [
    { z: -100, height: 38, seed: seed + 4, darken: 0.78 },
    { z: -70, height: 24, seed: seed + 5, darken: 0.84 },
    { z: -45, height: 12, seed: seed + 6, darken: 0.9 },
  ],
};

function Ridges({ preset, seed }: { preset: keyof typeof RIDGE_PRESETS; seed: number }) {
  const s = useStyle();
  const layers = useMemo(() => RIDGE_PRESETS[preset](seed), [preset, seed]);
  const geos = useMemo(
    () =>
      layers.map((l) => {
        const c = new THREE.Color(s.ground).multiplyScalar(l.darken);
        return ridgeGeometry({ width: 420, segments: 40, height: l.height, seed: l.seed, color: `#${c.getHexString()}` });
      }),
    [layers, s.ground],
  );
  return (
    <group>
      {layers.map((l, i) => (
        <mesh key={l.seed} geometry={geos[i]} position={[0, -1, l.z]}>
          <meshBasicMaterial vertexColors side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

// ── Biome set dressing ───────────────────────────────────────

function City({ seed }: { seed: number }) {
  const s = useStyle();
  const blocks = useMemo(() => {
    const rand = mulberry32(seed);
    return Array.from({ length: 34 }, (_, i) => {
      const side = i % 2 ? 1 : -1;
      const w = 3 + rand() * 4;
      const h = 4 + rand() * 16;
      return { pos: [side * (7 + rand() * 12), h / 2, 14 - Math.floor(i / 2) * 5.5] as [number, number, number], size: [w, h, 3 + rand() * 3] as [number, number, number], dark: rand() > 0.6 };
    });
  }, [seed]);
  return (
    <group>
      {blocks.map((b, i) => (
        <mesh key={i} position={b.pos}>
          <boxGeometry args={b.size} />
          <meshLambertMaterial color={b.dark ? s.soft : s.light} flatShading />
        </mesh>
      ))}
    </group>
  );
}

function Forest({ seed }: { seed: number }) {
  const spots = useMemo(() => {
    const rand = mulberry32(seed);
    const out: { pos: [number, number, number]; scale: number }[] = [];
    while (out.length < 46) {
      const x = (rand() - 0.5) * 80;
      const z = 18 - rand() * 80;
      if (Math.abs(x) < 6 && z > -20) continue; // keep a clearing on the camera path
      out.push({ pos: [x, 0, z], scale: 1.2 + rand() * 1.6 });
    }
    return out;
  }, [seed]);
  return (
    <group>
      {spots.map((p, i) => (
        <group key={i} position={p.pos} scale={p.scale}>
          <Prop asset="pine" />
        </group>
      ))}
    </group>
  );
}

/** Interior: walls face inward and are single-sided, so the camera can sit outside them. */
function Room() {
  const s = useStyle();
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -2]}>
        <planeGeometry args={[30, 36]} />
        <meshLambertMaterial color={s.stone} />
      </mesh>
      <mesh position={[0, 6, -16]}>
        <planeGeometry args={[30, 12]} />
        <meshLambertMaterial color={s.light} />
      </mesh>
      <mesh position={[-15, 6, -2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[36, 12]} />
        <meshLambertMaterial color={s.light} />
      </mesh>
      <mesh position={[15, 6, -2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[36, 12]} />
        <meshLambertMaterial color={s.light} />
      </mesh>
      <mesh position={[0, 12, -2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, 36]} />
        <meshLambertMaterial color={s.soft} />
      </mesh>
      <mesh position={[4, 6.5, -15.95]}>
        <planeGeometry args={[4, 3]} />
        <meshBasicMaterial color={s.night ? "#2f2c26" : "#f4ecd2"} />
      </mesh>
      <mesh position={[-3, 7.2, -15.95]}>
        <planeGeometry args={[2.2, 2.8]} />
        <meshBasicMaterial color={s.soft} />
      </mesh>
    </group>
  );
}

function Specks({ seed, count, spread, color, floor }: { seed: number; count: number; spread: number; color: string; floor: number }) {
  const geometry = useMemo(() => {
    const rand = mulberry32(seed);
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (rand() - 0.5) * spread;
      arr[i * 3 + 1] = floor + rand() * spread * 0.4;
      arr[i * 3 + 2] = 10 - rand() * spread;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, [seed, count, spread, floor]);
  return (
    <points geometry={geometry}>
      <pointsMaterial color={color} size={0.35} sizeAttenuation />
    </points>
  );
}

function SkyClouds({ seed }: { seed: number }) {
  const spots = useMemo(() => {
    const rand = mulberry32(seed);
    return Array.from({ length: 22 }, () => ({
      pos: [(rand() - 0.5) * 70, -7 - rand() * 6, 15 - rand() * 70] as [number, number, number],
      scale: 2 + rand() * 3,
    }));
  }, [seed]);
  return (
    <group>
      {spots.map((c, i) => (
        <group key={i} position={c.pos} scale={c.scale}>
          <Prop asset="cloud" />
        </group>
      ))}
    </group>
  );
}

/** Sun or moon. Unfogged, so it is hidden unless the camera is at this station. */
function Celestial({ index }: { index: number }) {
  const s = useStyle();
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (ref.current) ref.current.visible = Math.abs(viewState.beat - index) < 0.6;
  });
  return (
    <group ref={ref} position={[28, 34, -110]}>
      <mesh>
        <circleGeometry args={[7, 32]} />
        <meshBasicMaterial color={s.night ? "#efe6c8" : s.accent} fog={false} transparent opacity={s.night ? 0.95 : 0.7} />
      </mesh>
      <mesh position={[0, 0, -0.5]}>
        <circleGeometry args={[10.5, 32]} />
        <meshBasicMaterial color={s.night ? "#6a6455" : "#efe6c8"} fog={false} transparent opacity={0.4} />
      </mesh>
    </group>
  );
}

function Biome({ beat, index, seed }: { beat: Beat; index: number; seed: number }) {
  const s = useStyle();
  switch (beat.biome) {
    case "steppe":
      return (
        <>
          <Ground index={index} amp={0.16} speed={0.6} freq={0.11} animated />
          <Ridges preset="steppe" seed={seed} />
        </>
      );
    case "sea":
      return <Ground index={index} amp={0.45} speed={1.1} freq={0.16} animated />;
    case "desert":
      return (
        <>
          <Ground index={index} amp={1.3} speed={0} freq={0.05} animated={false} />
          <Ridges preset="desert" seed={seed} />
        </>
      );
    case "city":
      return (
        <>
          <Ground index={index} amp={0} speed={0} freq={0} animated={false} />
          <City seed={seed} />
        </>
      );
    case "forest":
      return (
        <>
          <Ground index={index} amp={0.2} speed={0} freq={0.09} animated={false} />
          <Forest seed={seed} />
        </>
      );
    case "mountains":
      return (
        <>
          <Ground index={index} amp={0.5} speed={0} freq={0.07} animated={false} />
          <Ridges preset="mountains" seed={seed} />
        </>
      );
    case "room":
      return <Room />;
    case "void":
      return <Specks seed={seed} count={500} spread={80} color={s.ink} floor={-10} />;
    case "sky":
      return <SkyClouds seed={seed} />;
  }
}

// ── Props placement ──────────────────────────────────────────

type Placed = { pos: [number, number, number]; rotY: number; scale: number; seed: number };

export function placeObject(o: SceneObject, beatIndex: number, objIndex: number): Placed[] {
  const rand = mulberry32(beatIndex * 7919 + objIndex * 104729 + 1);
  const side = objIndex % 2 ? 1 : -1;
  let anchor: [number, number, number];
  let spread = 3;
  let scale = o.scale;
  switch (o.placement) {
    case "near":
      anchor = [side * (1.2 + rand() * 3.5), 0, 3 - rand() * 6];
      break;
    case "far":
      anchor = [(rand() - 0.5) * 50, 0, -32 - rand() * 25];
      spread = 9;
      scale *= 2;
      break;
    case "floating":
      anchor = [(rand() - 0.5) * 12, 3 + rand() * 4, -2 - rand() * 10];
      spread = 4;
      break;
    case "ground":
      anchor = [(rand() - 0.5) * 22, 0, 5 - rand() * 22];
      spread = 5;
      break;
  }
  return Array.from({ length: o.count }, (_, k) => {
    const angle = rand() * Math.PI * 2;
    const r = k === 0 ? 0 : spread * Math.sqrt(k) * (0.6 + rand() * 0.6);
    return {
      pos: [anchor[0] + Math.cos(angle) * r, anchor[1] + (o.placement === "floating" ? (rand() - 0.5) * 2 : 0), anchor[2] + Math.sin(angle) * r],
      rotY: (rand() - 0.5) * 1.6,
      scale: scale * (0.85 + rand() * 0.3),
      seed: rand(),
    };
  });
}

function Floating({ children, seed }: { children: React.ReactNode; seed: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.position.y = Math.sin(t * 0.8 + seed * 20) * 0.35;
    ref.current.rotation.y = Math.sin(t * 0.3 + seed * 10) * 0.4;
  });
  return <group ref={ref}>{children}</group>;
}

// ── Weather ──────────────────────────────────────────────────

function Precipitation({ kind, index, seed }: { kind: "rain" | "snow"; index: number; seed: number }) {
  const s = useStyle();
  const ref = useRef<THREE.Points>(null);
  const count = kind === "rain" ? 1400 : 900;
  const geometry = useMemo(() => {
    const rand = mulberry32(seed + 77);
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (rand() - 0.5) * 60;
      arr[i * 3 + 1] = rand() * 30;
      arr[i * 3 + 2] = 15 - rand() * 60;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, [count, seed]);

  useFrame((_, delta) => {
    if (!ref.current || !isNear(index)) return;
    const pos = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    const fall = (kind === "rain" ? 22 : 2.2) * delta;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) - fall;
      if (y < 0) y += 30;
      pos.setY(i, y);
      if (kind === "snow") pos.setX(i, pos.getX(i) + Math.sin(y + i) * delta * 0.4);
    }
    pos.needsUpdate = true;
  });

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial
        color={kind === "rain" ? s.soft : s.night ? "#f2ead2" : "#fbf7ea"}
        size={kind === "rain" ? 0.12 : 0.22}
        sizeAttenuation
        transparent
        opacity={kind === "rain" ? 0.7 : 0.95}
      />
    </points>
  );
}

// ── Station ──────────────────────────────────────────────────

export function Station({ beat, index, style, z }: { beat: Beat; index: number; style: StationStyle; z: number }) {
  const seed = index * 131 + 17;
  return (
    <StyleContext.Provider value={style}>
      <group position={[0, 0, z]}>
        <Biome beat={beat} index={index} seed={seed} />
        {beat.biome !== "room" && <Celestial index={index} />}
        {beat.weather === "rain" || beat.weather === "storm" ? <Precipitation kind="rain" index={index} seed={seed} /> : null}
        {beat.weather === "snow" && <Precipitation kind="snow" index={index} seed={seed} />}
        {style.night && beat.biome !== "room" && <Specks seed={seed + 9} count={260} spread={200} color="#efe6c8" floor={25} />}
        {beat.objects.map((o, oi) =>
          placeObject(o, index, oi).map((p, k) => {
            const prop = (
              <group position={p.pos} rotation={[0, p.rotY, 0]} scale={p.scale}>
                <Prop asset={o.asset} seed={p.seed} />
              </group>
            );
            return o.placement === "floating" ? (
              <Floating key={`${oi}-${k}`} seed={p.seed}>
                {prop}
              </Floating>
            ) : (
              <group key={`${oi}-${k}`}>{prop}</group>
            );
          }),
        )}
      </group>
    </StyleContext.Provider>
  );
}
