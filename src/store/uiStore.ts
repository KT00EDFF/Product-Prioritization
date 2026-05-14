import { create } from "zustand";

interface UiState {
  showSettings: boolean;
  showObjectives: boolean;
  /** When true (during presentation mode), drag-and-drop is re-enabled and editing chrome reappears. */
  isInteracting: boolean;
  setShowSettings: (v: boolean) => void;
  setShowObjectives: (v: boolean) => void;
  setInteracting: (v: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  showSettings: false,
  showObjectives: false,
  isInteracting: false,
  setShowSettings: (v) => set({ showSettings: v }),
  setShowObjectives: (v) => set({ showObjectives: v }),
  setInteracting: (v) => set({ isInteracting: v }),
}));
