import { describe, expect, it } from "vitest";

import { buildItems, filterItems, type PaletteData } from "./palette";

const data: PaletteData = {
  projects: [
    { slug: "osuthuru", title: "Osuthuru" },
    { slug: "rideprofit", title: "RideProfit" },
  ],
  github: "https://github.com/x",
  linkedin: null,
};

const hrefs = (items: ReturnType<typeof buildItems>) =>
  items.flatMap((i) => (i.action.type === "navigate" ? [[i.label, i.action.href]] : []));

describe("buildItems", () => {
  it("lists pages, roles, projects, links and the theme switch", () => {
    const items = buildItems({ data, pathname: "/", currentRoleId: null });
    expect(new Set(items.map((i) => i.group))).toEqual(
      new Set(["Pages", "Role", "Projects", "Links", "Settings"]),
    );
    expect(items.filter((i) => i.group === "Projects")).toHaveLength(2);
  });

  it("works before the project list has loaded", () => {
    const items = buildItems({ data: null, pathname: "/", currentRoleId: null });
    expect(items.some((i) => i.group === "Projects")).toBe(false);
    expect(items.some((i) => i.group === "Pages")).toBe(true);
  });

  it("only lists a link that exists", () => {
    const labels = buildItems({ data, pathname: "/", currentRoleId: null })
      .filter((i) => i.group === "Links")
      .map((i) => i.label);
    expect(labels).toEqual(["GitHub"]);
  });

  it("keeps the chosen role on pages and projects", () => {
    const links = hrefs(buildItems({ data, pathname: "/", currentRoleId: "devops" }));
    expect(links).toContainEqual(["Skills and evidence", "/skills?role=devops"]);
    expect(links).toContainEqual(["Osuthuru", "/projects/osuthuru?role=devops"]);
    expect(links).toContainEqual(["Matcher demo", "/demo"]);
  });

  it("changes the role on the page you are on when that page uses a role", () => {
    const onSkills = hrefs(
      buildItems({ data, pathname: "/skills", currentRoleId: null }),
    );
    expect(onSkills).toContainEqual(["Show work for Backend", "/skills?role=backend"]);
    const onProject = hrefs(
      buildItems({ data, pathname: "/projects/x", currentRoleId: null }),
    );
    expect(onProject).toContainEqual(["Show work for Backend", "/?role=backend"]);
  });
});

describe("filterItems", () => {
  const items = buildItems({ data, pathname: "/", currentRoleId: null });

  it("returns everything for an empty search", () => {
    expect(filterItems(items, "  ")).toEqual(items);
  });

  it("matches labels and keywords, in any case", () => {
    expect(filterItems(items, "RIDE").map((i) => i.label)).toEqual(["RideProfit"]);
    expect(filterItems(items, "resume").map((i) => i.label)).toEqual(["CV"]);
  });

  it("needs every word to match", () => {
    expect(filterItems(items, "show devops").map((i) => i.id)).toEqual(["role-devops"]);
    expect(filterItems(items, "zzzz")).toEqual([]);
  });
});
