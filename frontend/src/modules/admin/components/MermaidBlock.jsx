import { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';

let mermaidInitialized = false;

function ensureMermaidInitialized() {
  if (mermaidInitialized) return;
  mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'strict' });
  mermaidInitialized = true;
}

// Renders a ```mermaid code block from the enterprise docs as an actual
// diagram. Docs content is our own trusted source (bundled admin-only
// documentation, never user input), so injecting the rendered SVG is safe.
export default function MermaidBlock({ code }) {
  const containerRef = useRef(null);
  const [error, setError] = useState(null);
  // Math.random() is impure — useState's lazy initializer is the sanctioned
  // way to capture a one-time impure value (React guarantees it runs exactly
  // once per mount, unlike calling it directly in the render body).
  const [diagramId] = useState(() => `mermaid-${Math.random().toString(36).slice(2)}`);

  useEffect(() => {
    let cancelled = false;
    ensureMermaidInitialized();

    mermaid.render(diagramId, code)
      .then(({ svg }) => {
        if (!cancelled && containerRef.current) {
          containerRef.current.innerHTML = svg;
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to render diagram');
      });

    return () => { cancelled = true; };
  }, [code, diagramId]);

  if (error) {
    return (
      <div className="my-4 p-3 border border-amber-200 bg-amber-50 rounded-lg text-xs text-amber-700">
        Diagram failed to render: {error}
      </div>
    );
  }

  return <div ref={containerRef} className="my-4 overflow-x-auto flex justify-center" />;
}
