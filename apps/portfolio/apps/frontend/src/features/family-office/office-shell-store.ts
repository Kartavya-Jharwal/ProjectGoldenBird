import { create } from "zustand";
import { persist } from "zustand/middleware";

type OfficeShell = {
  collapsed: boolean;
  openGroup: string | null;
  shock: number;
  spend: number;
  toggleCollapsed: () => void;
  setOpenGroup: (title: string | null) => void;
  setShock: (value: number) => void;
  setSpend: (value: number) => void;
};

export const useOfficeShell = create<OfficeShell>()(persist((set) => ({
  collapsed: false,
  openGroup: null,
  shock: 0,
  spend: 1,
  toggleCollapsed: () => set(state => ({ collapsed: !state.collapsed })),
  setOpenGroup: (openGroup) => set({ openGroup }),
  setShock: (shock) => set({ shock }),
  setSpend: (spend) => set({ spend }),
}), {
  name: "goldenbird:office-shell",
  partialize: (state) => ({ collapsed: state.collapsed, shock: state.shock, spend: state.spend }),
}));
