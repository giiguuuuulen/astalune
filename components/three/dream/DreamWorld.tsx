"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { pointer, useDream } from "@/lib/store";
import type { Beat, DreamScene } from "@/lib/scene/schema";
import { Station } from "./Station";
import { STATION_GAP, stationStyle, viewState, type StationStyle } from "./style";

const pos = new THREE.Vector3();
const look = new THREE.Vector3();
const currentLook = new THREE.Vector3();
const FLASH = new THREE.Color("#fbf6e4");

/** Camera moves for interiors: same intent as outdoors, but they stay inside the 30×36×12 room. */
function roomPose(mode: Beat["camera"], t: number, outPos: THREE.Vector3, outLook: THREE.Vector3) {
  switch (mode) {
    case "dolly-in":
      outPos.set(0, 2.2, 14 - 9 * t);
      outLook.set(0, 2, -16);
      break;
    case "orbit": {
      const a = -0.6 + 1.2 * t;
      outPos.set(Math.sin(a) * 10, 3.2, 2 + Math.cos(a) * 10);
      outLook.set(0, 1.6, -2);
      break;
    }
    case "fly-over":
      outPos.set(-4 + 8 * t, 8, 13 - 10 * t);
      outLook.set(0, 0.5, -12);
      break;
    case "fall":
      outPos.set(0, 10 - 7 * t, 11);
      outLook.set(0, 0, -6);
      break;
    case "rise":
      outPos.set(0, 1.8 + 5 * t, 13 - 5 * t);
      outLook.set(0, 3 + 6 * t, -16);
      break;
  }
}

/** Camera position and target for one beat at local progress t (0..1), relative to the station. */
function cameraPose(beat: Beat, t: number, outPos: THREE.Vector3, outLook: THREE.Vector3) {
  if (beat.biome === "room") return roomPose(beat.camera, t, outPos, outLook);
  switch (beat.camera) {
    case "dolly-in":
      outPos.set(0, 2.2, 22 - 15 * t);
      outLook.set(0, 2, -12);
      break;
    case "orbit": {
      const a = -0.7 + 1.4 * t;
      outPos.set(Math.sin(a) * 15, 4 + Math.sin(t * Math.PI) * 1.5, Math.cos(a) * 15);
      outLook.set(0, 1.6, -1);
      break;
    }
    case "fly-over":
      outPos.set(-4 + 8 * t, 13 - 4 * t, 26 - 28 * t);
      outLook.set(0, 0, -14 - 10 * t);
      break;
    case "fall":
      outPos.set(0, 30 - 26 * t, 13);
      outLook.set(0, 0, -5 + 3 * t);
      break;
    case "rise":
      outPos.set(0, 1.8 + 17 * t, 17 - 5 * t);
      outLook.set(0, 4 + 22 * t, -32);
      break;
  }
}

function DreamCamera({ beats }: { beats: Beat[] }) {
  const f = useRef(0);
  useFrame(({ camera }, delta) => {
    const n = beats.length;
    const goal = useDream.getState().progress * n;
    f.current = THREE.MathUtils.damp(f.current, goal, 3.5, delta);
    viewState.beat = f.current;
    const i = Math.min(n - 1, Math.max(0, Math.floor(f.current)));
    const t = THREE.MathUtils.clamp(f.current - i, 0, 1);
    cameraPose(beats[i], t, pos, look);
    const z = -i * STATION_GAP;
    pos.z += z;
    look.z += z;
    pos.x += pointer.x * 0.5;
    pos.y += pointer.y * 0.3;
    // A beat change jumps STATION_GAP ahead; the damping turns it into a short flight through fog.
    const k = 1 - Math.exp(-delta * 4);
    camera.position.lerp(pos, k);
    currentLook.lerp(look, k);
    camera.lookAt(currentLook);
  });
  return null;
}

/** Background + fog colour follow the camera from beat to beat; storms flash. */
function Atmosphere({ styles, beats }: { styles: StationStyle[]; beats: Beat[] }) {
  const background = useRef<THREE.Color>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const fog = useRef<THREE.Fog>(null);
  const flash = useRef(0);

  useFrame((_, delta) => {
    if (!background.current || !fog.current) return;
    const f = THREE.MathUtils.clamp(viewState.beat, 0, styles.length - 1);
    const a = Math.floor(f);
    const b = Math.min(styles.length - 1, a + 1);
    const t = THREE.MathUtils.smoothstep(f - a, 0.35, 0.65);
    const color = background.current.copy(styles[a].bg).lerp(styles[b].bg, t);

    if (beats[Math.round(f)]?.weather === "storm") {
      if (flash.current <= 0 && Math.random() < delta * 0.25) flash.current = 1;
      if (flash.current > 0) {
        color.lerp(FLASH, flash.current * 0.6);
        flash.current -= delta * 4;
      }
    }

    fog.current.color.copy(color);
    fog.current.near = THREE.MathUtils.lerp(styles[a].fogNear, styles[b].fogNear, t);
    fog.current.far = THREE.MathUtils.lerp(styles[a].fogFar, styles[b].fogFar, t);
    if (hemi.current) hemi.current.intensity = THREE.MathUtils.lerp(styles[a].lightLevel, styles[b].lightLevel, t);
  });

  return (
    <>
      <color ref={background} attach="background" args={[styles[0].bg]} />
      <fog ref={fog} attach="fog" args={[styles[0].bg, styles[0].fogNear, styles[0].fogFar]} />
      <hemisphereLight ref={hemi} args={["#fff8e6", "#7d7562", styles[0].lightLevel]} />
    </>
  );
}

export default function DreamWorld({ scene }: { scene: DreamScene }) {
  const styles = useMemo(() => scene.beats.map((b) => stationStyle(b, scene.tint)), [scene]);
  const first = scene.beats[0];
  const start = useMemo(() => {
    const p = new THREE.Vector3();
    cameraPose(first, 0, p, new THREE.Vector3());
    return p.toArray() as [number, number, number];
  }, [first]);

  return (
    <div className="fixed inset-0 h-dvh w-screen" aria-hidden>
      <Canvas dpr={[1, 1.75]} camera={{ fov: 52, near: 0.1, far: 500, position: start }} gl={{ antialias: true }}>
        <directionalLight position={[-20, 30, 15]} intensity={1.3} color="#fff2d6" />
        <Atmosphere styles={styles} beats={scene.beats} />
        <DreamCamera beats={scene.beats} />
        {scene.beats.map((beat, i) => (
          <Station key={i} beat={beat} index={i} style={styles[i]} z={-i * STATION_GAP} />
        ))}
      </Canvas>
    </div>
  );
}
