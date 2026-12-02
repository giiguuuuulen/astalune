import { createContext, useContext } from "react";
import * as THREE from "three";
import type { Beat, DreamScene } from "@/lib/scene/schema";

/** Colours for one beat ("station"), derived from time of day, biome and the dream's tint. */
export type StationStyle = {
  bg: THREE.Color;
  ground: string;
  ink: string;
  soft: string;
  light: string;
  stone: string;
  accent: string;
  night: boolean;
  fogNear: number;
  fogFar: number;
  /** Hemisphere light intensity: dimmer at night so pale props glow against the dark. */
  lightLevel: number;
};

const BASE_BG: Record<Beat["timeOfDay"], string> = {
  dawn: "#dfcdb3",
  day: "#d9d0b4",
  dusk: "#cbb393",
  night: "#3a3a37",
};

const TINT: Record<DreamScene["tint"], string | null> = {
  paper: null,
  amber: "#e0b860",
  rose: "#d9a59a",
  sage: "#a9b48f",
  slate: "#8f9aa3",
  ochre: "#c9a25a",
  ink: "#34322d",
};

const BIOME_GROUND: Partial<Record<Beat["biome"], [string, number]>> = {
  sea: ["#8f9aa3", 0.22],
  desert: ["#c9a25a", 0.25],
  forest: ["#a9b48f", 0.18],
  mountains: ["#8e866f", 0.15],
  city: ["#6f6a5e", 0.15],
};

const FOG: Record<Beat["weather"], [number, number]> = {
  clear: [16, 120],
  fog: [3, 48],
  rain: [8, 85],
  snow: [8, 85],
  storm: [5, 65],
};

export function stationStyle(beat: Beat, tint: DreamScene["tint"]): StationStyle {
  const night = beat.timeOfDay === "night";
  const bg = new THREE.Color(BASE_BG[beat.timeOfDay]);
  const tintColor = TINT[tint];
  if (tintColor) bg.lerp(new THREE.Color(tintColor), night ? 0.07 : tint === "ink" ? 0.14 : 0.2);

  const ground = bg.clone().multiplyScalar(night ? 1.12 : 0.92);
  const biomeTint = BIOME_GROUND[beat.biome];
  if (biomeTint) ground.lerp(new THREE.Color(biomeTint[0]), biomeTint[1]);

  let [fogNear, fogFar] = FOG[beat.weather];
  if (beat.biome === "void") [fogNear, fogFar] = [4, 60];
  if (beat.biome === "room") fogFar = Math.max(fogFar, 90);

  return {
    bg,
    ground: `#${ground.getHexString()}`,
    ink: night ? "#e6ddc2" : "#34322d",
    soft: night ? "#bdb397" : "#5c574c",
    light: night ? "#b5ad95" : "#e6dec7",
    stone: night ? "#a59c84" : "#8f876f",
    accent: "#e6c65a",
    night,
    fogNear,
    fogFar,
    lightLevel: night ? 1.05 : beat.timeOfDay === "dusk" ? 1.5 : 1.7,
  };
}

export const StyleContext = createContext<StationStyle | null>(null);

export function useStyle(): StationStyle {
  const style = useContext(StyleContext);
  if (!style) throw new Error("useStyle outside a dream station");
  return style;
}

/** Where the camera is along the dream, as a float beat index. Written by the camera rig. */
export const viewState = { beat: 0 };

/** World-space distance between stations; larger than the fog range so only one is visible. */
export const STATION_GAP = 300;
