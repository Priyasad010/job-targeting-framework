import { describe, expect, it } from "vitest";

import { splitMyPart } from "./project-text";

describe("splitMyPart", () => {
  it("separates the team description from the writer's own part", () => {
    expect(
      splitMyPart("Group project (team of 4): a web app. My part: the admin hub."),
    ).toEqual({
      overview: "Group project (team of 4): a web app.",
      myPart: "the admin hub.",
    });
  });

  it("returns the whole text when there is no 'My part'", () => {
    expect(splitMyPart("Personal project: an app.")).toEqual({
      overview: "Personal project: an app.",
      myPart: null,
    });
  });

  it("does not invent a part from an empty marker", () => {
    expect(splitMyPart("A project. My part:").myPart).toBeNull();
  });
});
