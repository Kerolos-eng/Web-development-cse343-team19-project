import { Component, Suspense, lazy, useMemo } from "react";
import { useMotionTheme } from "../../hooks/useMotionTheme";
import { isWebGLAvailable } from "../../utils/webgl";

const SummaryOrb3D = lazy(() => import("./SummaryOrb3D"));

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function OrbFallback({ reduceMotion }) {
  return (
    <div
      aria-hidden="true"
      className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-sand/80 bg-cream/80 ${
        reduceMotion ? "" : "animate-pulse"
      }`}
    >
      <span className="h-9 w-9 rounded-full bg-gradient-to-br from-brand/75 to-amber-500/60 shadow-sm" />
    </div>
  );
}

export default function SummaryLoader() {
  const { shouldReduceMotion } = useMotionTheme();
  const webglSupported = useMemo(() => isWebGLAvailable(), []);
  const fallback = <OrbFallback reduceMotion={shouldReduceMotion} />;

  return (
    <div
      role="status"
      aria-live="polite"
      className="panel-soft mt-4 flex items-center gap-4 p-4"
    >
      {shouldReduceMotion || !webglSupported ? (
        fallback
      ) : (
        <WebGLErrorBoundary fallback={fallback}>
          <Suspense fallback={fallback}>{<SummaryOrb3D />}</Suspense>
        </WebGLErrorBoundary>
      )}
      <div className="min-w-0">
        <p className="text-sm font-semibold">Distilling key points...</p>
        <p className="mt-1 text-xs text-muted">
          Reading the post and generating a concise summary.
        </p>
      </div>
    </div>
  );
}
