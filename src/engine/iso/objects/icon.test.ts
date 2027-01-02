import { expect, it } from "vitest";
import { lucideIcon } from "../../../schema/icons.ts";
import { iconShape } from "./icon.ts";

it("preserves closed bodies, open gaps and intricate line art", () => {
  for (const [name, style] of Object.entries({
    cloud: "solid",
    workflow: "solid",
    "key-round": "solid",
    heart: "solid",
    zap: "solid",
    webhook: "raised",
    fingerprint: "tile",
    rocket: "tile",
  }))
    expect(iconShape(lucideIcon(name) ?? []).style, name).toBe(style);
});

it("keeps narrow gaps open on a tile and never fills a compound path", () => {
  expect(
    iconShape([
      ["path", { d: "M2 9h20" }],
      ["path", { d: "M2 12h20" }],
    ]).style,
  ).toBe("tile");
  expect(iconShape([["path", { d: "M1 1h22v22H1ZM6 6h12v12H6Z" }]]).style).toBe("tile");
});

it("keeps joined arc flags separate, repeated coordinates and reflected controls", () => {
  const shape = iconShape([["path", { d: "m1 2 2 3a2 2 0 011-1q2 0 2 2t2 2" }]]);
  expect(shape.parts[0]?.attributes.d).toBe("M1 2L3 5A2 2 0 0 1 4 4Q6 4 6 6Q6 8 8 8");
});

it("can classify the bundled catalogue without discarding any detail", async () => {
  const { icons } = await import("lucide");
  const failures: string[] = [];
  const counts = { solid: 0, raised: 0, tile: 0 };
  for (const [name, icon] of Object.entries(icons)) {
    const shape = iconShape(icon);
    if (
      !shape.parts.length ||
      shape.parts.length !== icon.length ||
      /Infinity|NaN/.test(JSON.stringify(shape))
    )
      failures.push(name);
    counts[shape.style]++;
  }
  console.info("Lucide exports by treatment", counts);
  expect(failures).toEqual([]);
});
