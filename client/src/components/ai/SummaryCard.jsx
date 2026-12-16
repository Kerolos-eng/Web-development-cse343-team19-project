import { motion as Motion } from "motion/react";
import { useMotionTheme } from "../../hooks/useMotionTheme";

export default function SummaryCard({ summary, cached }) {
  const { shouldReduceMotion } = useMotionTheme();
  if (!summary?.text) return null;

  const lines = summary.text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const generatedTime = summary.generatedAt
    ? new Date(summary.generatedAt).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : null;

  return (
    <div style={{ perspective: "900px" }} className="mt-4">
      <Motion.section
        aria-label="AI Post Summary"
        initial={
          shouldReduceMotion
            ? { opacity: 1 }
            : { opacity: 0, rotateX: -24, y: -8 }
        }
        animate={{ opacity: 1, rotateX: 0, y: 0 }}
        transition={{
          duration: shouldReduceMotion ? 0 : 0.42,
          ease: [0.22, 1, 0.36, 1],
        }}
        style={{ transformOrigin: "top center" }}
        className="panel-soft border-brand/25 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand/15 text-xs font-bold text-brand"
            >
              ✦
            </span>
            <h2 className="text-sm font-bold tracking-tight">AI Summary</h2>
            {cached && (
              <span className="rounded-full bg-cream px-2 py-0.5 text-[11px] font-medium text-muted">
                Cached
              </span>
            )}
          </div>
          {generatedTime && (
            <span className="text-xs text-muted">{generatedTime}</span>
          )}
        </div>

        <ul className="mt-3 space-y-2 text-sm leading-relaxed">
          {lines.map((line, index) => (
            <Motion.li
              key={`${index}-${line.slice(0, 16)}`}
              initial={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 4 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.28,
                delay: shouldReduceMotion ? 0 : 0.12 + index * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {line}
            </Motion.li>
          ))}
        </ul>
      </Motion.section>
    </div>
  );
}
