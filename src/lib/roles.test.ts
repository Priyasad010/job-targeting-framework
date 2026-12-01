import { describe, expect, it } from "vitest";

import { parseRole, ROLES, splitByRole, withRole } from "./roles";

const devops = ROLES[0];
const records = [
  { name: "a", roleTags: ["backend"] },
  { name: "b", roleTags: ["devops", "backend"] },
  { name: "c", roleTags: [] },
];

describe("parseRole", () => {
  it("accepts known roles in any case", () => {
    expect(parseRole("devops")?.id).toBe("devops");
    expect(parseRole("Full-Stack")?.id).toBe("full-stack");
  });

  it("ignores missing, unknown and repeated values", () => {
    expect(parseRole(undefined)).toBeNull();
    expect(parseRole("designer")).toBeNull();
    expect(parseRole(["devops", "backend"])).toBeNull();
  });
});

describe("splitByRole", () => {
  it("separates matching records without dropping any", () => {
    const { matched, others } = splitByRole(records, devops);
    expect(matched.map((r) => r.name)).toEqual(["b"]);
    expect(others.map((r) => r.name)).toEqual(["a", "c"]);
  });

  it("keeps the original order when there is no role", () => {
    expect(splitByRole(records, null)).toEqual({ matched: [], others: records });
  });
});

describe("withRole", () => {
  it("adds the role only when one is selected", () => {
    expect(withRole("/skills", devops)).toBe("/skills?role=devops");
    expect(withRole("/skills", null)).toBe("/skills");
  });
});
