import { Component, Suspense, lazy, useMemo, useState } from "react";
import { motion as Motion } from "motion/react";
import { useMotionTheme } from "../hooks/useMotionTheme";
import { isWebGLAvailable } from "../utils/webgl";
import { ARCHITECTURE_NODES } from "../components/about/architectureNodes";

const ArchitectureScene3D = lazy(
  () => import("../components/about/ArchitectureScene3D")
);

class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export default function AboutProjectPage() {
  const { shouldReduceMotion } = useMotionTheme();
  const webglSupported = useMemo(() => isWebGLAvailable(), []);
  const [selectedId, setSelectedId] = useState("api");

  const selectedNode =
    ARCHITECTURE_NODES.find((n) => n.id === selectedId) ||
    ARCHITECTURE_NODES[0];

  const fallbackView = (
    <div className="grid gap-3 sm:grid-cols-2">
      {ARCHITECTURE_NODES.map((node) => (
        <button
          key={node.id}
          type="button"
          onClick={() => setSelectedId(node.id)}
          className={`panel-soft p-4 text-left transition-colors duration-200 ${
            selectedId === node.id ? "border-brand" : ""
          }`}
        >
          <p className="text-sm font-bold">{node.label}</p>
          <p className="mt-1 text-xs text-muted">{node.subtitle}</p>
        </button>
      ))}
    </div>
  );

  return (
    <section className="panel max-w-4xl space-y-5 p-5 sm:p-8">
      <div>
        <h1 className="page-heading text-2xl sm:text-3xl">
          Threadline System Architecture
        </h1>
        <p className="mt-2 text-sm text-muted">
          Select a node to inspect how the React client, Express + Socket.IO
          server, MongoDB Atlas, and Anthropic Claude work together.
        </p>
      </div>

      {shouldReduceMotion || !webglSupported ? (
        fallbackView
      ) : (
        <SceneErrorBoundary fallback={fallbackView}>
          <Suspense fallback={fallbackView}>
            <ArchitectureScene3D
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          </Suspense>
        </SceneErrorBoundary>
      )}

      <Motion.div
        key={selectedNode.id}
        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.25 }}
        className="panel-soft p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">{selectedNode.label}</h2>
          <span className="text-xs font-medium text-muted">
            {selectedNode.subtitle}
          </span>
        </div>
        <p className="mt-2 text-sm leading-relaxed">{selectedNode.details}</p>
      </Motion.div>
    </section>
  );
}
