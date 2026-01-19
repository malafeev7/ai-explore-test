import { StreamEvent } from "../types";

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null;
};

const parseEvent = (value: unknown): StreamEvent | null => {
  if (!isRecord(value) || typeof value.event !== "string") {
    return null;
  }

  if (!isRecord(value.data)) {
    return null;
  }

  if (value.event === "token" && typeof value.data.delta === "string") {
    return { event: "token", data: { delta: value.data.delta } };
  }

  if (value.event === "done") {
    return { event: "done", data: value.data };
  }

  if (value.event === "error" && typeof value.data.message === "string") {
    return { event: "error", data: { message: value.data.message } };
  }

  return null;
};

export const parseJsonl = (text: string): StreamEvent[] => {
  const events: StreamEvent[] = [];
  const lines = text.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }

    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const event = parseEvent(parsed);
      if (event) {
        events.push(event);
      }
    } catch {
      continue;
    }
  }

  return events;
};
