import { describe, expect, it, vi } from "vitest";
import { toLocalCalendarDate } from "@/services/posService";

describe("POS local date filtering", () => {
  it("uses the UTC+8 local calendar day for a 06:30 UTC transaction", () => {
    vi.stubEnv("TZ", "Asia/Manila");
    expect(toLocalCalendarDate("2026-01-15T06:30:00.000Z")).toBe("2026-01-15");
    vi.unstubAllEnvs();
  });
});
