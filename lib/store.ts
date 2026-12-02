import { create } from "zustand";

/**
 * UI state shared by the HUD and the 3D scene.
 * `progress` (0..1) changes every scroll frame: the scene reads it with
 * getState() inside useFrame, so React only re-renders on `section` changes.
 */
type DreamState = {
  progress: number;
  section: number;
  archiveOpen: boolean;
  soundOn: boolean;
  setProgress: (progress: number, sectionCount: number) => void;
  setArchiveOpen: (open: boolean) => void;
  toggleSound: () => void;
};

export const useDream = create<DreamState>((set, get) => ({
  progress: 0,
  section: 0,
  archiveOpen: false,
  soundOn: false,
  setProgress: (progress, sectionCount) => {
    const section = Math.min(sectionCount - 1, Math.floor(progress * sectionCount + 0.15));
    if (section !== get().section) set({ progress, section });
    else set({ progress });
  },
  setArchiveOpen: (archiveOpen) => set({ archiveOpen }),
  toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
}));

/** Pointer position in normalised device coords (-1..1), written without re-rendering. */
export const pointer = { x: 0, y: 0, px: 0, py: 0 };
