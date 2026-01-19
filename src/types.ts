export type StreamEvent =
  | { event: "token"; data: { delta: string } }
  | { event: "done"; data: unknown }
  | { event: "error"; data: { message: string } };

export type PlayerStatus = "idle" | "streaming" | "done" | "error";

export type VegaLiteSpec = Record<string, unknown>;

export type SpecState =
  | { kind: "empty" }
  | { kind: "collecting"; raw: string }
  | { kind: "parsed"; raw: string; spec: VegaLiteSpec }
  | { kind: "invalid"; raw: string; reason: string };
