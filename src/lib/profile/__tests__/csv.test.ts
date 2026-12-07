import { describe, expect, it } from "vitest";
import { csvField } from "../csv";

describe("csvField", () => {
  it("quotes commas, quotes and newlines", () => {
    expect(csvField('Mac, "cheese"')).toBe('"Mac, ""cheese"""');
    expect(csvField("a\nb")).toBe('"a\nb"');
    expect(csvField("plain")).toBe("plain");
  });
  it("leaves numbers alone and blanks nulls", () => {
    expect(csvField(412)).toBe("412");
    expect(csvField(null)).toBe("");
  });
  it("defuses formulas", () => {
    expect(csvField("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
  });
});
