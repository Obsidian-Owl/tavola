import { create } from "zustand";

const saved = (() => { try { return localStorage.getItem("hl-theme") || "auto"; } catch { return "auto"; } })();

export const useStore = create((set) => ({
  month: null, // linked month index across the revenue and fuel charts
  monthSource: null,
  setMonth: (month, monthSource = null) => set({ month, monthSource }),
  region: null,
  setRegion: (region) => set({ region }),
  cost: null,
  setCost: (cost) => set({ cost }),
  theme: saved,
  cycleTheme: () => set((s) => {
    const order = ["auto", "light", "dark"];
    const theme = order[(order.indexOf(s.theme) + 1) % 3];
    try { localStorage.setItem("hl-theme", theme); } catch {}
    return { theme };
  }),
  active: "overview",
  setActive: (active) => set({ active }),
}));
