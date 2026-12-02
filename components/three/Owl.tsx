"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { pointer } from "@/lib/store";
import { PALETTE } from "./util";

const target = new THREE.Vector3();
const lookQuat = new THREE.Quaternion();
const helper = new THREE.Object3D();

function Eye({ x }: { x: number }) {
  return (
    <group position={[x, 0.12, 0.9]}>
      <mesh>
        <circleGeometry args={[0.36, 7]} />
        <meshBasicMaterial color={PALETTE.inkSoft} />
      </mesh>
      <mesh position={[0, 0, 0.01]}>
        <circleGeometry args={[0.25, 20]} />
        <meshBasicMaterial color={PALETTE.moon} />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <circleGeometry args={[0.12, 16]} />
        <meshBasicMaterial color={PALETTE.ink} />
      </mesh>
      <mesh position={[0.05, 0.06, 0.03]}>
        <circleGeometry args={[0.035, 8]} />
        <meshBasicMaterial color={PALETTE.paper} />
      </mesh>
    </group>
  );
}

/**
 * Astralune's guardian: a low-poly owl in the foreground that keeps watching
 * the camera (and the pointer) as you drift away into the dream.
 */
export function Owl(props: { position: [number, number, number] }) {
  const head = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const nextBlink = useRef(2.5);

  useFrame(({ camera, clock }, delta) => {
    const t = clock.elapsedTime;
    const h = head.current;
    if (h) {
      // Aim at the camera, nudged by the pointer, in the head's parent space.
      target.copy(camera.position);
      target.x += pointer.x * 3;
      target.y += pointer.y * 2;
      h.parent!.worldToLocal(target);
      helper.position.copy(h.position);
      helper.lookAt(target);
      lookQuat.copy(helper.quaternion);
      h.quaternion.slerp(lookQuat, 1 - Math.exp(-delta * 3));
      h.rotation.z += Math.sin(t * 0.7) * 0.0015;
    }
    // Blink every few seconds.
    if (eyes.current) {
      const since = t - nextBlink.current;
      const closed = since > 0 && since < 0.14;
      eyes.current.scale.y = THREE.MathUtils.lerp(eyes.current.scale.y, closed ? 0.08 : 1, 0.5);
      if (since > 0.14) nextBlink.current = t + 2.5 + Math.random() * 3.5;
    }
  });

  return (
    <group {...props}>
      {/* body */}
      <mesh position={[0, -1.55, -0.1]} scale={[1, 1.25, 0.85]}>
        <icosahedronGeometry args={[1.25, 1]} />
        <meshLambertMaterial color={PALETTE.ink} flatShading />
      </mesh>
      <mesh position={[0, -1.35, 0.85]} scale={[0.75, 0.95, 0.3]}>
        <icosahedronGeometry args={[0.9, 0]} />
        <meshLambertMaterial color={PALETTE.inkSoft} flatShading />
      </mesh>
      {/* head */}
      <group ref={head}>
        <mesh scale={[1.18, 1, 0.95]}>
          <icosahedronGeometry args={[1, 1]} />
          <meshLambertMaterial color={PALETTE.ink} flatShading />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.68, 0.88, 0]} rotation={[0, 0, -side * 0.45]}>
            <coneGeometry args={[0.24, 0.62, 4]} />
            <meshLambertMaterial color={PALETTE.ink} flatShading />
          </mesh>
        ))}
        <group ref={eyes}>
          <Eye x={-0.4} />
          <Eye x={0.4} />
        </group>
        <mesh position={[0, -0.2, 0.98]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.11, 0.32, 4]} />
          <meshLambertMaterial color={PALETTE.fog} flatShading />
        </mesh>
      </group>
    </group>
  );
}
