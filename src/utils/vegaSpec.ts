import { VegaLiteSpec } from "../types";

export const validateVegaLiteSpec = (spec: unknown) => {
  if (!spec || typeof spec !== "object") {
    return { valid: false, reason: "Spec is not an object." };
  }

  const typedSpec = spec as VegaLiteSpec;
  if (!("mark" in typedSpec)) {
    return { valid: false, reason: "Missing required field: mark." };
  }

  if (!("encoding" in typedSpec)) {
    return { valid: false, reason: "Missing required field: encoding." };
  }

  return { valid: true, reason: "" };
};
