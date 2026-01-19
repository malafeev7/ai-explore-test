import { useCallback, useEffect, useMemo } from "react";
import Controls from "../../components/Controls";
import SpecPanel from "../../components/SpecPanel";
import StatusBadge from "../../components/StatusBadge";
import StreamingOutput from "../../components/StreamingOutput";
import VegaPreview from "../../components/VegaPreview";
import { useDumpPlayer } from "../../hooks/useDumpPlayer";
import { useVegaSpecExtractor } from "../../hooks/useVegaSpecExtractor";

const AiExplorePage = () => {
  const {
    events,
    status,
    outputText,
    lastEvent,
    errorMessage,
    speed,
    fileName,
    loadDump,
    play,
    stop,
    reset,
    setSpeed,
  } = useDumpPlayer();
  const { state: specState, pushDelta, reset: resetSpec } = useVegaSpecExtractor();

  useEffect(() => {
    if (lastEvent?.event === "token") {
      pushDelta(lastEvent.data.delta);
    }
  }, [lastEvent, pushDelta]);

  const handleLoad = useCallback(
    async (file: File) => {
      resetSpec();
      await loadDump(file);
    },
    [loadDump, resetSpec]
  );

  const handleReset = useCallback(() => {
    reset();
    resetSpec();
  }, [reset, resetSpec]);

  const parsedSpec = useMemo(() => {
    return specState.kind === "parsed" ? specState.spec : null;
  }, [specState]);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>AI Explore</h1>
          <p className="subtitle">SSE dump player with Vega-Lite preview</p>
        </div>
        <StatusBadge status={status} />
      </header>

      <section className="controls-row">
        <Controls
          status={status}
          hasEvents={events.length > 0}
          speed={speed}
          fileName={fileName}
          onLoad={handleLoad}
          onPlay={play}
          onStop={stop}
          onReset={handleReset}
          onSpeedChange={setSpeed}
        />
        {errorMessage && <div className="error">{errorMessage}</div>}
      </section>

      <main className="grid">
        <StreamingOutput text={outputText} />
        <VegaPreview spec={parsedSpec} />
        <SpecPanel state={specState} />
      </main>
    </div>
  );
};

export default AiExplorePage;
