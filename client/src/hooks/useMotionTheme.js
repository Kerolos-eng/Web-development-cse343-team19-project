import { useContext } from "react";
import { MotionThemeContext } from "../context/motionThemeContext";

export function useMotionTheme() {
  const ctx = useContext(MotionThemeContext);
  if (!ctx) {
    throw new Error("useMotionTheme must be used within MotionThemeProvider");
  }
  return ctx;
}
