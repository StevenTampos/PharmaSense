import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { toLocalCalendarDate } from "@/services/posService";

beforeAll(() => {
  vi.stubEnv("TZ", "Asia/Manila");
});

afterAll(() => {
  vi.unstubAllEnvs();
});

describe("POS local date filtering", () => {
  it("uses the UTC+8 local calendar day for a late-night UTC transaction", () => {
    expect(toLocalCalendarDate("2026-01-14T22:30:00.000Z")).toBe("2026-01-15");
  });
});
