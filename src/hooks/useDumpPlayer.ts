import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_SPEED, MAX_DELAY_MS, MIN_DELAY_MS } from "../constants";
import { StreamEvent, PlayerStatus } from "../types";
import { parseJsonl } from "../utils/jsonl";
import { randomBetween } from "../utils/rng";

export type DumpPlayerApi = {
  events: StreamEvent[];
  cursor: number;
  status: PlayerStatus;
  outputText: string;
  lastEvent: StreamEvent | null;
  errorMessage: string | null;
  speed: number;
  fileName: string | null;
  loadDump: (file: File) => Promise<void>;
  play: () => void;
  stop: () => void;
  reset: () => void;
  setSpeed: (multiplier: number) => void;
};

const clampSpeed = (value: number) => {
  if (Number.isNaN(value)) {
    return DEFAULT_SPEED;
  }

  return Math.min(Math.max(value, 0.25), 4);
};

export const useDumpPlayer = (): DumpPlayerApi => {
  const [events, setEvents] = useState<StreamEvent[]>([]);
  const [cursor, setCursor] = useState(0);
  const [status, setStatus] = useState<PlayerStatus>("idle");
  const [outputText, setOutputText] = useState("");
  const [lastEvent, setLastEvent] = useState<StreamEvent | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [speed, setSpeedState] = useState(DEFAULT_SPEED);
  const [fileName, setFileName] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);
  const isPlayingRef = useRef(false);
  const cursorRef = useRef(0);
  const eventsRef = useRef<StreamEvent[]>([]);
  const tickRef = useRef<() => void>(() => undefined);

  // Sync refs with state (optimized - only when needed)
  eventsRef.current = events;
  cursorRef.current = cursor;

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const stop = useCallback(() => {
    isPlayingRef.current = false;
    clearTimer();
  }, []);

  const scheduleNext = useCallback(() => {
    clearTimer();
    const delay = randomBetween(MIN_DELAY_MS, MAX_DELAY_MS) / speed;
    timerRef.current = window.setTimeout(() => {
      tickRef.current();
    }, delay);
  }, [speed]);

  const tick = useCallback(() => {
    if (!isPlayingRef.current) {
      return;
    }

    const nextEvent = eventsRef.current[cursorRef.current];
    if (!nextEvent) {
      setStatus("done");
      stop();
      return;
    }

    setLastEvent(nextEvent);

    if (nextEvent.event === "token") {
      if (nextEvent.data.delta) {
        setOutputText((prev) => prev + nextEvent.data.delta);
      }
    }

    if (nextEvent.event === "done") {
      setStatus("done");
      stop();
      return;
    }

    if (nextEvent.event === "error") {
      setStatus("error");
      setErrorMessage(nextEvent.data.message || "Unknown error");
      stop();
      return;
    }

    const nextCursor = cursorRef.current + 1;
    cursorRef.current = nextCursor;
    setCursor(nextCursor);

    scheduleNext();
  }, [scheduleNext, stop]);

  tickRef.current = tick;

  const play = useCallback(() => {
    if (isPlayingRef.current) {
      return;
    }

    if (!eventsRef.current.length) {
      setStatus("error");
      setErrorMessage("No valid events loaded.");
      return;
    }

    setStatus("streaming");
    setErrorMessage(null);
    isPlayingRef.current = true;
    scheduleNext();
  }, [scheduleNext]);

  const reset = useCallback(() => {
    stop();
    setOutputText("");
    setStatus("idle");
    setErrorMessage(null);
    setLastEvent(null);
    setCursor(0);
    setFileName(null);
    cursorRef.current = 0;
  }, [stop]);

  const loadDump = useCallback(async (file: File) => {
    stop();
    setStatus("idle");
    setErrorMessage(null);
    setLastEvent(null);
    setOutputText("");
    setCursor(0);
    setFileName(file.name);
    cursorRef.current = 0;

    try {
      const text = await file.text();
      const parsedEvents = parseJsonl(text);
      setEvents(parsedEvents);

      if (!parsedEvents.length) {
        setStatus("error");
        setErrorMessage("No valid events found in the file.");
      }
    } catch (error) {
      setEvents([]);
      setStatus("error");
      setErrorMessage(error instanceof Error ? error.message : "Failed to load file.");
      setFileName(null);
    }
  }, [stop]);

  const setSpeed = useCallback((multiplier: number) => {
    setSpeedState(clampSpeed(multiplier));
  }, []);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    events,
    cursor,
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
  };
};
