"use client";

import { createContext, useContext, useEffect } from "react";

interface ThemeModeContextValue {
  isDarkMode: false;
  themeMode: "light";
}

const lightTheme: ThemeModeContextValue = {
  isDarkMode: false,
  themeMode: "light",
};

const ThemeModeContext = createContext<ThemeModeContextValue | null>(null);

export function ThemeModeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.dataset.theme = "light";
    document.body.dataset.theme = "light";
  }, []);

  return (
    <ThemeModeContext.Provider value={lightTheme}>
      {children}
    </ThemeModeContext.Provider>
  );
}

export default function useThemeMode() {
  const context = useContext(ThemeModeContext);
  if (!context) throw new Error("useThemeMode must be used within ThemeModeProvider");
  return context;
}
