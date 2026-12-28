import { createHash } from "node:crypto";

export function computeViolationFingerprint(ruleId: string, route: string, selector: string): string {
  return createHash("sha256")
    .update(JSON.stringify([ruleId, route, selector]))
    .digest("hex")
    .slice(0, 16);
}
