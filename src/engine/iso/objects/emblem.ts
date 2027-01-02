import { NODE_KINDS } from "../../../schema/graph.ts";
import { LUCIDE_GRID, LUCIDE_STROKE } from "../../../schema/icons.ts";
import type { IconShape } from "./icon.ts";
import type { Drawing, Frame, Mark } from "./marks.ts";
import { ink } from "./relief.ts";
import { followsIcon } from "./select.ts";

export const HOSTS = NODE_KINDS.filter((kind) => !followsIcon(kind));
type Host = (typeof HOSTS)[number];
// Offset to the viewer's right and height above the floor. Keep the face,
// fork, folded corner, front light and the queue's first two blocks visible.
const place: Readonly<Record<Host, readonly [number, number]>> = {
  actor: [28, 2],
  database: [18, 7],
  document: [19, 0],
  decision: [17, 12],
  queue: [25, 0],
};

/** A small emblem moves with the host. Fine details need the full tag size. */
export const emblem = (frame: Frame, kind: Host, shape: IconShape): Drawing | undefined => {
  const { parts, style, bodies } = shape;
  if (parts.length > 4) return undefined;
  const [x, z] = place[kind];
  const layer = (shift: number, children: readonly Mark[]): Mark => ({
    tag: "g",
    attributes: {
      transform: `translate(${x + shift} ${-z * frame.up - shift * 0.55}) matrix(.96 ${frame.down * 0.4} -.09 1 0 0) translate(${-LUCIDE_GRID / 2} ${-LUCIDE_GRID / 2})`,
    },
    children,
  });
  const body = style === "solid" && bodies.length === 1 ? bodies[0] : undefined;
  const cut = body === undefined ? undefined : parts[body];
  const face = (tint: number) => ({
    tag: cut?.tag ?? "rect",
    fill: tint,
    attributes: {
      ...(cut?.attributes ?? {
        x: -2,
        y: -2,
        width: LUCIDE_GRID + 4,
        height: LUCIDE_GRID + 4,
        rx: 7,
      }),
      "stroke-width": 1.45,
    },
  });
  const marks = [layer(1.8, [face(58)]), layer(0, [face(6)])];
  const detail = parts.flatMap((part, i) => (i === body ? [] : [ink(part, LUCIDE_STROKE, 100)]));
  return { marks, ...(detail.length ? { stamp: layer(0, detail) } : {}) };
};
