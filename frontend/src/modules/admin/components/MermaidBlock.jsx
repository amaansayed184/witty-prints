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
          // Mermaid emits width="100%" (plus a max-width style pinned to the
          // diagram's own natural width), which force-fits the SVG's native
          // aspect ratio into whatever the prose column's width happens to
          // be. That's fine for diagrams shaped close to that column, but
          // ruinous at the extremes this doc set actually has: a tall
          // multi-entity ER diagram gets stretched to 2500px+ tall, and a
          // wide multi-step swimlane gets squashed to an illegible sliver a
          // few px tall — same root cause, opposite symptom.
          //
          // Removing (or auto-ing) `width` alone doesn't fix it: a `viewBox`
          // only establishes an intrinsic *ratio*, not an intrinsic *size*
          // (that CSS/SVG distinction only kicks in when width/height
          // attributes are also present) — so with no width, a replaced
          // element like this still falls back to filling the containing
          // block, identical in practice to width:100%. The only way to get
          // true native-pixel rendering is to set explicit width/height in
          // px, read straight from the viewBox we already have. The
          // container below scrolls (both axes, height capped) rather than
          // the page stretching to fit whatever that turns out to be.
          const svgEl = containerRef.current.querySelector('svg');
          if (svgEl) {
            const viewBox = svgEl.viewBox.baseVal;
            if (viewBox && viewBox.width && viewBox.height) {
              svgEl.style.width = `${viewBox.width}px`;
              svgEl.style.height = `${viewBox.height}px`;
            }
            svgEl.removeAttribute('width');
            svgEl.style.maxWidth = 'none';
            svgEl.style.display = 'block';
            svgEl.style.margin = '0 auto';
          }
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

  return (
    <div
      ref={containerRef}
      className="my-4 max-h-[70vh] overflow-auto border border-gray-100 rounded-lg p-2"
    />
  );
}
