import { describe, expect, it } from "vitest";

import { describeHealth, formatUptime } from "./health-view";

const ok = {
  status: "ok",
  database: "up",
  pgvector: true,
  latencyMs: 42,
  uptimeSeconds: 125,
};

describe("describeHealth", () => {
  it("says Operational, with the database time and uptime, when all is well", () => {
    const view = describeHealth(ok);
    expect(view.label).toBe("Operational");
    expect(view.detail).toContain("42 ms");
    expect(view.detail).toContain("2 min");
  });

  it("says Degraded and names the problem when the database is down", () => {
    const view = describeHealth({
      ...ok,
      status: "error",
      database: "down",
      pgvector: false,
    });
    expect(view.label).toBe("Degraded");
    expect(view.detail).toContain("database");
  });

  it("names the missing vector extension when only that is wrong", () => {
    const view = describeHealth({ ...ok, status: "error", pgvector: false });
    expect(view.label).toBe("Degraded");
    expect(view.detail).toContain("vector");
  });

  it("says Unreachable for anything that is not a health answer", () => {
    for (const body of [null, "oops", {}, { status: "ok" }, [1]]) {
      expect(describeHealth(body).label).toBe("Unreachable");
    }
  });
});

describe("formatUptime", () => {
  it("uses the largest sensible unit", () => {
    expect(formatUptime(5)).toBe("5 s");
    expect(formatUptime(125)).toBe("2 min");
    expect(formatUptime(3 * 3600 + 5 * 60)).toBe("3 h 5 min");
    expect(formatUptime(3 * 86400)).toBe("3 days");
    expect(formatUptime(-4)).toBe("0 s");
  });
});
