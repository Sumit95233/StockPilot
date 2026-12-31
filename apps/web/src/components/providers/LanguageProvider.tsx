"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type LanguageMode = "en" | "hinglish";

interface LanguageContextValue {
  mode: LanguageMode;
  isHinglish: boolean;
  setMode: (next: LanguageMode) => void;
  toggleMode: () => void;
  t: (en: string, hinglish: string) => string;
}

const STORAGE_KEY = "stockpilot_lang_mode";

const LanguageContext = createContext<LanguageContextValue>({
  mode: "en",
  isHinglish: false,
  setMode: () => undefined,
  toggleMode: () => undefined,
  t: (en) => en,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<LanguageMode>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "hinglish" || saved === "en") setModeState(saved);
    } catch {
      // Ignore storage access issues (private browsing)
    }
  }, []);

  const setMode = useCallback((next: LanguageMode) => {
    setModeState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage access issues
    }
  }, []);

  const toggleMode = useCallback(() => {
    setMode(mode === "en" ? "hinglish" : "en");
  }, [mode, setMode]);

  const t = useCallback((en: string, hinglish: string) => (mode === "hinglish" ? hinglish : en), [mode]);

  return (
    <LanguageContext.Provider value={{ mode, isHinglish: mode === "hinglish", setMode, toggleMode, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
