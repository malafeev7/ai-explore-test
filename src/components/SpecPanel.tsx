import { useCallback, useMemo, useState } from "react";
import { SpecState } from "../types";

type SpecPanelProps = {
  state: SpecState;
};

const SpecPanel = ({ state }: SpecPanelProps) => {
  const [copied, setCopied] = useState(false);

  const rawText = useMemo(() => {
    if (state.kind === "parsed") {
      return JSON.stringify(state.spec, null, 2);
    }

    if (state.kind === "invalid" || state.kind === "collecting") {
      return state.raw;
    }

    return "";
  }, [state]);

  const handleCopy = useCallback(async () => {
    if (!rawText) {
      return;
    }

    try {
      await navigator.clipboard.writeText(rawText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }, [rawText]);

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>Spec panel</h2>
        <span className={`spec-status spec-${state.kind}`}>{state.kind}</span>
      </div>
      {state.kind === "invalid" && <div className="error">{state.reason}</div>}
      {state.kind === "parsed" && (
        <button type="button" className="secondary" onClick={handleCopy}>
          {copied ? "Copied" : "Copy spec"}
        </button>
      )}
      <pre className="spec-output">{rawText || "—"}</pre>
    </div>
  );
};

export default SpecPanel;
