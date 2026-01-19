import { useEffect, useRef, useState } from "react";
import embed, { type Result } from "vega-embed";
import { DATA } from "../constants";
import { VegaLiteSpec } from "../types";

type VegaPreviewProps = {
  spec: VegaLiteSpec | null;
};

const VegaPreview = ({ spec }: VegaPreviewProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    if (!spec) {
      if (viewRef.current) {
        viewRef.current.finalize();
        viewRef.current = null;
      }
      containerRef.current.innerHTML = "";
      setError(null);
      return;
    }

    const enhancedSpec: VegaLiteSpec = {
      ...spec,
      data: { values: DATA },
      mark:
        typeof spec.mark === "object" && spec.mark !== null
          ? {
              ...spec.mark,
              cornerRadius: 8,
              stroke: "rgba(255, 255, 255, 0.3)",
              strokeWidth: 1,
            }
          : spec.mark,
      encoding: {
        ...spec.encoding,
        ...(!spec.encoding?.color && {
          color: {
            field: "revenue",
            type: "quantitative",
            scale: {
              range: ["#667eea", "#764ba2", "#f093fb"],
            },
            legend: null,
          },
        }),
      },
      config: {
        ...spec.config,
        view: {
          ...spec.config?.view,
          stroke: "transparent",
        },
        background: "transparent",
        axis: {
          ...spec.config?.axis,
          domainColor: "#cbd5e1",
          gridColor: "#e2e8f0",
          gridWidth: 1,
          tickColor: "#94a3b8",
          tickWidth: 1,
          labelColor: "#475569",
          labelFontSize: 12,
          labelFontWeight: 500,
          titleColor: "#1e293b",
          titleFontSize: 14,
          titleFontWeight: 600,
          titlePadding: 10,
          labelPadding: 8,
        },
        bar: {
          ...spec.config?.bar,
          cornerRadiusTop: 8,
          cornerRadiusBottom: 8,
          stroke: "rgba(255, 255, 255, 0.3)",
          strokeWidth: 1,
        },
        text: {
          ...spec.config?.text,
          fill: "#1e293b",
          fontSize: 12,
          fontWeight: 500,
        },
        padding: 20,
      },
    };

    setError(null);

    const renderChart = async () => {
      try {
        if (viewRef.current) {
          viewRef.current.finalize();
        }
        containerRef.current.innerHTML = "";
        const result = await embed(containerRef.current, enhancedSpec, {
          actions: false,
          renderer: "svg",
        });
        viewRef.current = result;
      } catch (embedError) {
        setError(embedError instanceof Error ? embedError.message : "Failed to render chart.");
        viewRef.current = null;
      }
    };

    void renderChart();

    return () => {
      if (viewRef.current) {
        viewRef.current.finalize();
        viewRef.current = null;
      }
    };
  }, [spec]);

  return (
    <div className="panel">
      <h2>Vega chart preview</h2>
      {!spec && <div className="placeholder">Spec not parsed yet.</div>}
      {spec && error && <div className="error">{error}</div>}
      <div ref={containerRef} className="chart-container" />
    </div>
  );
};

export default VegaPreview;
