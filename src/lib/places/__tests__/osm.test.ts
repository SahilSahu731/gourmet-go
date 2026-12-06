import { describe, expect, it } from "vitest";
import {
  areaKey,
  boundingBox,
  haversine,
  overpassQuery,
  parseCuisines,
  parseOverpass,
} from "../osm";

// Shape of a real Overpass JSON response (test fixture).
const fixture = JSON.stringify({
  version: 0.6,
  elements: [
    {
      type: "node",
      id: 101,
      lat: 12.9351,
      lon: 77.6244,
      tags: {
        amenity: "restaurant",
        name: "Test Dosa House",
        cuisine: "indian;south_indian",
        "addr:street": "80 Feet Road",
        "addr:city": "Bengaluru",
        opening_hours: "Mo-Su 07:00-22:00",
      },
    },
    {
      type: "way",
      id: 202,
      center: { lat: 12.936, lon: 77.625 },
      tags: { amenity: "cafe", name: "Test Café" },
    },
    { type: "node", id: 303, lat: 12.9, lon: 77.6, tags: { amenity: "restaurant" } },
    { type: "node", id: 404, lat: 12.9, lon: 77.6, tags: { amenity: "bar", name: "Some Bar" } },
  ],
});

describe("parseOverpass", () => {
  it("turns nodes and ways into places, skipping unnamed ones", () => {
    const places = parseOverpass(fixture);
    expect(places.map((p) => p.osmId)).toEqual(["node/101", "way/202", "node/404"]);
    expect(places[0]).toMatchObject({
      name: "Test Dosa House",
      kind: "restaurant",
      cuisines: ["indian", "south indian"],
      address: "80 Feet Road, Bengaluru",
      openingHours: "Mo-Su 07:00-22:00",
    });
    expect(places[1]).toMatchObject({ lat: 12.936, lng: 77.625, kind: "cafe" });
    expect(places[2].kind).toBe("other");
  });

  it("rejects HTML error pages and runtime errors", () => {
    expect(() => parseOverpass("<html>Error: runtime error</html>")).toThrow();
    expect(() =>
      parseOverpass(JSON.stringify({ elements: [], remark: "runtime error: Query timed out" })),
    ).toThrow();
  });
});

describe("geo helpers", () => {
  it("parses cuisine tags", () => {
    expect(parseCuisines("Pizza; italian;pizza")).toEqual(["pizza", "italian"]);
    expect(parseCuisines(undefined)).toEqual([]);
  });

  it("computes distances", () => {
    // ~1.11 km per 0.01° latitude
    expect(haversine(12.93, 77.62, 12.94, 77.62)).toBeGreaterThan(1100);
    expect(haversine(12.93, 77.62, 12.94, 77.62)).toBeLessThan(1120);
  });

  it("bounding box contains the radius", () => {
    const b = boundingBox(12.93, 77.62, 2000);
    expect(haversine(12.93, 77.62, b.maxLat, 77.62)).toBeCloseTo(2000, -1);
    expect(haversine(12.93, 77.62, 12.93, b.maxLng)).toBeCloseTo(2000, -1);
  });

  it("groups nearby points into the same area", () => {
    expect(areaKey(12.9352, 77.6245)).toBe(areaKey(12.9361, 77.6251));
    expect(overpassQuery(12.93, 77.62, 1500)).toContain("around:1500,12.93000,77.62000");
  });
});
