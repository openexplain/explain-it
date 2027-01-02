import { LUCIDE_GRID, LUCIDE_STROKE } from "../../../schema/icons.ts";
import type { IconShape } from "./icon.ts";
import type { Drawing, Frame, Mark, Paint } from "./marks.ts";
import { shapePoints } from "./outline.ts";

const face = {
  type: "linear",
  stops: [
    [0, 4],
    [0.6, 14],
    [1, 32],
  ],
} as const;

/** A plate carries intricate strokes inside its rim. Only its two ends
 * affect the convex outline, just as they do for an extruded path. */
const plate = (disc: boolean, tint: Paint): Mark => ({
  tag: disc ? "circle" : "rect",
  attributes: disc
    ? { cx: LUCIDE_GRID / 2, cy: LUCIDE_GRID / 2, r: 16, "stroke-width": 0.8 }
    : {
        x: -2.5,
        y: -2.5,
        width: LUCIDE_GRID + 5,
        height: LUCIDE_GRID + 5,
        rx: 5.5,
        "stroke-width": 0.8,
      },
  fill: tint,
});

export const ink = (part: Mark, width: number, stroke: number): Mark => ({
  ...part,
  attributes: { ...part.attributes, "stroke-width": width },
  fill: part.attributes.fill === "currentColor" ? stroke : "none",
  stroke,
});

/** A near-upright Lucide face, lit and tilted like the existing card.
 * All layers are translations of that face. Work in local units so one
 * drawing fits both passes of framing and any number of placements. */
export const iconDrawing = (frame: Frame, { style, parts, bodies }: IconShape): Drawing => {
  const tile = style === "tile",
    raised = style === "raised";
  // A single step leaves the four-unit openings in the glyph visible even
  // at high elevation. Thicker sides are safe on closed bodies and plates.
  const depth = raised ? 1 : 6;
  const disc = tile && parts.length > 6;
  const mid = LUCIDE_GRID / 2;
  const lean = frame.down * 0.58;
  const upright = frame.up + frame.down * 0.34;
  const size = tile ? (disc ? 1.85 : 1.97) : raised ? 2.57 : 2.74;
  const bottom = tile
    ? 22
    : Math.max(
        ...parts.flatMap((part) =>
          shapePoints(part).map((p) => (lean * (p.x - mid) + upright * (p.y - mid)) * size),
        ),
      );
  const y = tile ? -22 : Math.min(-13, Math.max(-29, 3 - bottom));
  const layer = (step: number, children: readonly Mark[]): Mark => ({
    tag: "g",
    attributes: {
      transform: `translate(${step - depth / 2} ${y - step * frame.down * 1.12}) matrix(.93 ${lean} ${-frame.down * 0.24} ${upright} 0 0) scale(${size}) translate(${-mid} ${-mid})`,
    },
    children,
  });
  const lines = (width: number, tint: number) => parts.map((part) => ink(part, width, tint));
  const blocks = bodies.length > 1;
  const details = parts
    .filter((_, i) => !bodies.includes(i))
    .map((p) => ink(p, blocks ? 1.5 : 1.85, 100));
  const solid = (fill: Paint): Mark[] =>
    parts.flatMap((part, i) =>
      bodies.includes(i)
        ? [{ ...part, attributes: { ...part.attributes, "stroke-width": 0.68 }, fill }]
        : [],
    );
  const cut = (fill: Paint) =>
    tile
      ? [plate(disc, fill)]
      : raised
        ? lines(LUCIDE_STROKE, 100)
        : [...(blocks ? details : []), ...solid(fill)];
  const back = cut(56),
    front = cut("gradient");
  if (!tile && !raised && !blocks) front.push(...details);
  const marks = Array.from({ length: depth }, (_, i) => layer(depth - i, back));
  const bounds = [marks[0], layer(0, front)].filter((m): m is Mark => !!m);
  if (raised) {
    const side = lines(1.32, 63);
    for (let i = depth; i > 0; i--) marks.push(layer(i, side));
    marks.push(layer(0, [...front, ...lines(1.22, 12)]));
  } else marks.push(layer(0, front));
  return {
    marks,
    bounds,
    ...(raised ? {} : { gradient: face }),
    ...(tile ? { stamp: layer(0, lines(1.72, 100)) } : {}),
  };
};
