import { ChangeEvent } from "react";
import { PlayerStatus } from "../types";

type ControlsProps = {
  status: PlayerStatus;
  hasEvents: boolean;
  speed: number;
  fileName: string | null;
  onLoad: (file: File) => void;
  onPlay: () => void;
  onStop: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
};

const Controls = ({
  status,
  hasEvents,
  speed,
  fileName,
  onLoad,
  onPlay,
  onStop,
  onReset,
  onSpeedChange,
}: ControlsProps) => {
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onLoad(file);
      event.target.value = "";
    }
  };

  return (
    <div className="controls">
      {fileName ? (
        <div className="file-name">
          <span className="file-icon">📄</span>
          <span className="file-name-text" title={fileName}>
            {fileName}
          </span>
        </div>
      ) : (
        <label className="file-input">
          Load dump
          <input type="file" accept=".jsonl" onChange={handleFileChange} />
        </label>
      )}
      <div className="button-row">
        <button type="button" onClick={onPlay} disabled={!hasEvents || status === "streaming"}>
          Play
        </button>
        <button type="button" onClick={onStop} disabled={status !== "streaming"}>
          Stop
        </button>
        <button type="button" onClick={onReset} disabled={!hasEvents && status === "idle"}>
          Reset
        </button>
      </div>
      <div className="speed-control">
        <label htmlFor="speed-range">Speed: {speed.toFixed(2)}x</label>
        <input
          id="speed-range"
          type="range"
          min={0.5}
          max={3}
          step={0.25}
          value={speed}
          onChange={(event) => onSpeedChange(Number(event.target.value))}
        />
      </div>
    </div>
  );
};

export default Controls;
