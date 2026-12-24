import { create } from "zustand";

const THEME_KEY = "cozy-pos-theme";
export type Theme = "dark" | "light";

type ThemeState = {
  theme: Theme;
  toggleTheme: () => void;
};

// index.html applies the stored class before first paint; this store follows it.
export const useThemeStore = create<ThemeState>((set) => ({
  theme: typeof document !== "undefined" && document.documentElement.classList.contains("light") ? "light" : "dark",
  toggleTheme: () =>
    set((state) => {
      const theme: Theme = state.theme === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("light", theme === "light");
      try {
        window.localStorage.setItem(THEME_KEY, theme);
      } catch {
        // The choice still applies until the tab closes.
      }
      return { theme };
    })
}));
