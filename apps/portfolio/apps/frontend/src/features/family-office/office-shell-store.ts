import { create } from "zustand";
import { persist } from "zustand/middleware";

type OfficeShell = {
  shock: number;
  spend: number;
  setShock: (value: number) => void;
  setSpend: (value: number) => void;
};

export const useOfficeShell = create<OfficeShell>()(persist((set) => ({
  shock: 0,
  spend: 1,
  setShock: (shock) => set({ shock }),
  setSpend: (spend) => set({ spend }),
}), {
  name: "goldenbird:office-shell",
  partialize: (state) => ({ shock: state.shock, spend: state.spend }),
}));
