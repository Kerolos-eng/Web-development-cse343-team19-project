import { useEffect, useMemo, useState } from "react";
import { MotionConfig } from "motion/react";
import { MotionThemeContext } from "./motionThemeContext";

const ANIMATIONS_KEY = "threadline_animations_off";
const THEME_KEY = "threadline_theme";

function readInitialAnimationsOff() {
  try {
    return localStorage.getItem(ANIMATIONS_KEY) === "true";
  } catch {
    return false;
  }
}

function readInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // ignore storage errors
  }
  if (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-color-scheme: dark)").matches
  ) {
    return "dark";
  }
  return "light";
}

export function MotionThemeProvider({ children }) {
  const [animationsOff, setAnimationsOff] = useState(readInitialAnimationsOff);
  const [theme, setTheme] = useState(readInitialTheme);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(ANIMATIONS_KEY, String(animationsOff));
    } catch {
      // ignore storage errors
    }
  }, [animationsOff]);

  const shouldReduceMotion = animationsOff || prefersReducedMotion;

  const value = useMemo(
    () => ({
      animationsOff,
      prefersReducedMotion,
      shouldReduceMotion,
      toggleAnimations: () => setAnimationsOff((prev) => !prev),
      theme,
      toggleTheme: () =>
        setTheme((prev) => (prev === "dark" ? "light" : "dark")),
    }),
    [animationsOff, prefersReducedMotion, shouldReduceMotion, theme]
  );

  return (
    <MotionThemeContext.Provider value={value}>
      <MotionConfig reducedMotion={shouldReduceMotion ? "always" : "user"}>
        {children}
      </MotionConfig>
    </MotionThemeContext.Provider>
  );
}
