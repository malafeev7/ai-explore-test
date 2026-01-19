import { useCallback, useEffect, useRef, useState } from "react";
import { SpecState, VegaLiteSpec } from "../types";
import { validateVegaLiteSpec } from "../utils/vegaSpec";

export type ExtractorApi = {
  state: SpecState;
  pushDelta: (delta: string) => void;
  reset: () => void;
};

type Mode = "idle" | "fenced" | "brace";

const OPEN_FENCE = "```json";
const CLOSE_FENCE = "```";

export const useVegaSpecExtractor = (): ExtractorApi => {
  const [state, setState] = useState<SpecState>({ kind: "empty" });
  const stateRef = useRef<SpecState>({ kind: "empty" });

  const modeRef = useRef<Mode>("idle");
  const bufferRef = useRef("");
  const fenceBacktickRef = useRef(0);
  const idleBufferRef = useRef("");
  const sawVegaLiteRef = useRef(false);
  const braceStateRef = useRef({ depth: 0, inString: false, escaped: false });

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const finalizeSpec = useCallback((raw: string) => {
    const cleaned = raw.trim();
    try {
      const parsed = JSON.parse(cleaned) as VegaLiteSpec;
      const validation = validateVegaLiteSpec(parsed);
      if (!validation.valid) {
        const newState = { kind: "invalid" as const, raw: cleaned, reason: validation.reason };
        stateRef.current = newState;
        setState(newState);
        return;
      }

      const newState = { kind: "parsed" as const, raw: cleaned, spec: parsed };
      stateRef.current = newState;
      setState(newState);
    } catch (error) {
      const newState = {
        kind: "invalid" as const,
        raw: cleaned,
        reason: error instanceof Error ? error.message : "Invalid JSON",
      };
      stateRef.current = newState;
      setState(newState);
    }
  }, []);

  const startCollecting = useCallback((mode: Mode) => {
    modeRef.current = mode;
    bufferRef.current = "";
    setState({ kind: "collecting", raw: "" });

    if (mode === "fenced") {
      fenceBacktickRef.current = 0;
    }

    if (mode === "brace") {
      braceStateRef.current = { depth: 0, inString: false, escaped: false };
    }
  }, []);

  const processFencedDelta = useCallback(
    (text: string) => {
      let i = 0;
      while (i < text.length) {
        const char = text[i];
        
        if (char === "`") {
          fenceBacktickRef.current += 1;
          if (fenceBacktickRef.current === CLOSE_FENCE.length) {
            let skipIndex = i + 1;
            let hasWhitespaceAfter = false;
            while (skipIndex < text.length) {
              const nextChar = text[skipIndex];
              if (nextChar === "\n" || nextChar === "\r" || nextChar === " " || nextChar === "\t") {
                hasWhitespaceAfter = true;
                skipIndex += 1;
              } else {
                break;
              }
            }
            if (hasWhitespaceAfter || skipIndex >= text.length) {
              const specToFinalize = bufferRef.current;
              finalizeSpec(specToFinalize);
              modeRef.current = "idle";
              bufferRef.current = "";
              fenceBacktickRef.current = 0;
              return true;
            }
            bufferRef.current += "`".repeat(fenceBacktickRef.current);
            fenceBacktickRef.current = 0;
            i += 1;
            continue;
          }
          i += 1;
          continue;
        }

        if (fenceBacktickRef.current > 0) {
          bufferRef.current += "`".repeat(fenceBacktickRef.current);
          fenceBacktickRef.current = 0;
        }

        bufferRef.current += char;
        i += 1;
      }

      setState({ kind: "collecting", raw: bufferRef.current });
      return false;
    },
    [finalizeSpec]
  );

  const processBraceDelta = useCallback(
    (text: string) => {
      for (let i = 0; i < text.length; i += 1) {
        const char = text[i];
        const braceState = braceStateRef.current;

        if (braceState.inString) {
          bufferRef.current += char;
          if (braceState.escaped) {
            braceState.escaped = false;
          } else if (char === "\\") {
            braceState.escaped = true;
          } else if (char === '"') {
            braceState.inString = false;
          }
          continue;
        }

        if (char === '"') {
          braceState.inString = true;
          bufferRef.current += char;
          continue;
        }

        if (char === "{") {
          braceState.depth += 1;
          bufferRef.current += char;
          continue;
        }

        if (char === "}") {
          braceState.depth -= 1;
          bufferRef.current += char;
          if (braceState.depth === 0) {
            finalizeSpec(bufferRef.current);
            modeRef.current = "idle";
            bufferRef.current = "";
            return true;
          }
          continue;
        }

        bufferRef.current += char;
      }

      setState({ kind: "collecting", raw: bufferRef.current });
      return false;
    },
    [finalizeSpec]
  );

  const pushDelta = useCallback(
    (delta: string) => {
      if (!delta || stateRef.current.kind === "parsed" || stateRef.current.kind === "invalid") {
        return;
      }

      if (modeRef.current === "fenced") {
        const finished = processFencedDelta(delta);
        if (finished) {
          return;
        }
        return;
      }

      if (modeRef.current === "brace") {
        processBraceDelta(delta);
        return;
      }

      const combined = `${idleBufferRef.current}${delta}`;

      if (!sawVegaLiteRef.current && /vega(-lite)?/i.test(combined)) {
        sawVegaLiteRef.current = true;
      }

      const fenceIndex = combined.indexOf(OPEN_FENCE);
      if (fenceIndex !== -1) {
        startCollecting("fenced");
        let startIndex = fenceIndex + OPEN_FENCE.length;
        while (startIndex < combined.length) {
          const char = combined[startIndex];
          if (char === "\n" || char === "\r" || char === " " || char === "\t") {
            startIndex += 1;
          } else {
            break;
          }
        }
        const remainder = combined.slice(startIndex);
        if (remainder) {
          processFencedDelta(remainder);
        }
        idleBufferRef.current = "";
        return;
      }

      if (sawVegaLiteRef.current) {
        const braceIndex = combined.indexOf("{");
        if (braceIndex !== -1) {
          startCollecting("brace");
          const remainder = combined.slice(braceIndex);
          const braceState = braceStateRef.current;
          braceState.depth = 0;
          processBraceDelta(remainder);
          idleBufferRef.current = "";
          return;
        }
      }

      idleBufferRef.current = combined.slice(-Math.max(OPEN_FENCE.length, 12));
    },
    [processBraceDelta, processFencedDelta, startCollecting]
  );

  const reset = useCallback(() => {
    modeRef.current = "idle";
    bufferRef.current = "";
    fenceBacktickRef.current = 0;
    idleBufferRef.current = "";
    sawVegaLiteRef.current = false;
    braceStateRef.current = { depth: 0, inString: false, escaped: false };
    setState({ kind: "empty" });
  }, []);

  return { state, pushDelta, reset };
};
