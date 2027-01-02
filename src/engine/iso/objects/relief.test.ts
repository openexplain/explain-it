import { expect, it } from "vitest";
import { ANGLE_ELEVATIONS, ANGLES } from "../../../schema/config.ts";
import { lucideIcon } from "../../../schema/icons.ts";
import { iconShape } from "./icon.ts";
import { frameOf, LINE_WIDTH } from "./marks.ts";
import { outlineOf } from "./outline.ts";
import { iconDrawing } from "./relief.ts";

it("keeps the full depth inside the platform width, at every viewing angle", () => {
  for (const angle of ANGLES) {
    const elevation = ANGLE_ELEVATIONS[angle];
    const frame = frameOf({ scale: 1, originX: 0, originY: 0, elevation });
    for (const name of [
      "cloud",
      "workflow",
      "webhook",
      "fingerprint",
      "zap",
      "can",
      "key-round",
      "heart",
      "network",
    ]) {
      const drawing = iconDrawing(frame, iconShape(lucideIcon(name) ?? []));
      const outline = outlineOf(drawing.marks, LINE_WIDTH);
      expect(outline.length, name).toBeGreaterThan(3);
      expect(Math.max(...outline.map((p) => Math.abs(p.x))), name).toBeLessThan(49);
      expect(Math.min(...outline.map((p) => p.y)), name).toBeLessThan(-32);
      expect(Math.max(...outline.map((p) => p.y)), name).toBeLessThan(19);
    }
  }
});

it.each(ANGLES)("leaves the four-unit openings of raised strokes clear at %s", (angle) => {
  const frame = frameOf({ scale: 1, originX: 0, originY: 0, elevation: ANGLE_ELEVATIONS[angle] });
  for (const name of ["webhook", "arrow-up-from-line"]) {
    const shape = iconShape(lucideIcon(name) ?? []);
    expect(shape.style).toBe("raised");
    const layers = iconDrawing(frame, shape).bounds ?? [];
    // A dot at the same point on both faces measures the full projected
    // extrusion. Its stroke must still leave space for the opposite edge.
    const dots = layers.map((layer) => ({
      ...layer,
      children: [{ tag: "circle", attributes: { cx: 0, cy: 0, r: 0 }, stroke: "none" as const }],
    }));
    const [a, b] = dots.map((dot) => outlineOf([dot], LINE_WIDTH)[0]);
    if (!a || !b) throw Error("missing face");
    const stroke = Number(layers[0]?.children?.[0]?.attributes["stroke-width"]);
    // Project the free space as a ring. Its shortest radius gives the
    // clearance in the most compressed direction of this particular view.
    const ring = outlineOf(
      dots.slice(0, 1).map((layer) => ({
        ...layer,
        children: [
          {
            tag: "circle",
            attributes: { cx: 0, cy: 0, r: 3.95 - stroke },
            stroke: "none" as const,
          },
        ],
      })),
      LINE_WIDTH,
    );
    const radius = Math.min(...ring.map((p) => Math.hypot(p.x - a.x, p.y - a.y)));
    const clearance = radius - Math.hypot(a.x - b.x, a.y - b.y);
    expect((clearance * 76) / 128).toBeGreaterThan(1);
  }
});
