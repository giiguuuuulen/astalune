import * as THREE from "three";

export const PALETTE = {
  paper: "#d9d0b4",
  paperDeep: "#cfc5a6",
  ink: "#34322d",
  inkSoft: "#4a463e",
  fog: "#b8ae93",
  moon: "#e6c65a",
  felt: "#e6dec7",
} as const;

/** Deterministic PRNG so the world looks the same on every visit. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A flat, front-facing mountain ridge made of three vertex rows
 * (peak, shoulder, base) with jitter, so it reads as faceted low-poly.
 */
export function ridgeGeometry(opts: {
  width: number;
  segments: number;
  height: number;
  seed: number;
  color: string;
}) {
  const { width, segments, height, seed, color } = opts;
  const rand = mulberry32(seed);
  const phase = rand() * 100;
  const base = new THREE.Color(color);
  const positions: number[] = [];
  const colors: number[] = [];
  const index: number[] = [];
  const shade = (k: number) => {
    const c = base.clone().multiplyScalar(k);
    colors.push(c.r, c.g, c.b);
  };

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const x = -width / 2 + u * width + (rand() - 0.5) * (width / segments) * 0.6;
    const wave =
      0.5 * Math.sin(u * 7.1 + phase) +
      0.3 * Math.sin(u * 17.3 + phase * 1.7) +
      0.2 * Math.sin(u * 41.9 + phase * 0.3);
    const peak = height * (0.55 + 0.45 * wave) + rand() * height * 0.12;
    positions.push(x, peak, 0);
    shade(0.94 + rand() * 0.12);
    positions.push(x + (rand() - 0.5) * 3, peak * (0.35 + rand() * 0.25), 0);
    shade(0.98 + rand() * 0.1);
    positions.push(x, -4, 0);
    shade(1.05);
  }
  for (let i = 0; i < segments; i++) {
    const a = i * 3;
    const b = (i + 1) * 3;
    // peak→shoulder band, then shoulder→base band
    index.push(a, a + 1, b, b, a + 1, b + 1);
    index.push(a + 1, a + 2, b + 1, b + 1, a + 2, b + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(index);
  return geo;
}
