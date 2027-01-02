import { convexHull, type Point } from "../../../checks/geometry.ts";
import type { NodeKind } from "../../../schema/graph.ts";
import { lucideIcon } from "../../../schema/icons.ts";
import { KIND_STYLES } from "../../theme/kinds.ts";
import { MAX_LIFT } from "../motion.ts";
import { project, type View } from "../project.ts";
import { PLATFORM, UNITS_PER_GRID } from "../sizes.ts";
import { emblem } from "./emblem.ts";
import { iconShape } from "./icon.ts";
import { KIND_OBJECTS } from "./kinds.ts";
import { bands, block, type Drawing, type Frame, frameOf, LINE_WIDTH, type Mark } from "./marks.ts";
import { outlineOf } from "./outline.ts";
import { iconDrawing } from "./relief.ts";
import { followsIcon, objectOf } from "./select.ts";
import { SEMANTIC_OBJECTS } from "./semantic.ts";

/** What an object is drawn from: the node's kind and icon, and the middle of its place on the floor. */
type ObjectNode = {
  readonly kind: NodeKind;
  readonly icon: string;
  readonly centre: { readonly x: number; readonly y: number };
};

/**
 * A node's object: its marks in its own units, `scale` pixels each, with its
 * middle at (x, y). `base` stays on the floor: the platform and the shadow.
 */
export type NodeObject = Drawing & {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly base: readonly Mark[];
  readonly tagIcon?: string;
  /** The convex outline of all it paints at rest, on screen. */
  readonly outline: readonly Point[];
  /** The same with the object lifted as high as it goes: what names and cards keep clear of. */
  readonly reach: readonly Point[];
};

const OBJECTS = { ...KIND_OBJECTS, ...SEMANTIC_OBJECTS };

type Appearance = Drawing & { readonly tagIcon?: string };
const drawingFor = (kind: NodeKind, icon: string, frame: Frame): Appearance => {
  const name = objectOf(kind, icon);
  const original = () => OBJECTS[name](frame, icon);
  if (name !== kind || icon === KIND_STYLES[kind].icon) return original();
  const glyph = lucideIcon(icon);
  if (!glyph) return original();
  const shape = iconShape(glyph);
  if (followsIcon(kind)) return iconDrawing(frame, shape);
  const host = original();
  const badge = emblem(frame, kind, shape);
  if (!badge) return { ...host, tagIcon: icon };
  return { ...host, ...badge, marks: [...host.marks, ...badge.marks] };
};

type LocalObject = Appearance & { readonly hull: readonly Point[] };

/** One build owns its drawings. Reuse them for route clearance, both framing
 * passes and repeated nodes, then let the lookup table go. */
export const objectBuilder = () => {
  const cache = new Map<string, LocalObject>();
  return (kind: NodeKind, icon: string, elevation?: number): LocalObject => {
    const key = `${kind}/${icon}/${elevation}`;
    const found = cache.get(key);
    if (found) return found;
    const frame = frameOf({ scale: 1, originX: 0, originY: 0, elevation });
    const drawing = drawingFor(kind, icon, frame);
    const result = { ...drawing, hull: outlineOf(drawing.bounds ?? drawing.marks, LINE_WIDTH) };
    cache.set(key, result);
    return result;
  };
};

/** Without the platform to fit on, an object is drawn larger. */
const BARE_UNITS_PER_GRID = 21;

/**
 * The drawing of a node as a recognisable object, on a thin platform or
 * straight on the floor; a `proposed` node's platform has bands (decision
 * 131). Pure geometry: `drawObject` puts it on the page.
 */
export const nodeObject = (
  { kind, icon, centre }: ObjectNode,
  view: View,
  { platform, proposed = false }: { readonly platform: boolean; readonly proposed?: boolean },
  build = objectBuilder(),
): NodeObject => {
  const frame = frameOf(view);
  const floor = project({ ...centre, z: 0 }, view);
  const scale = view.scale / (platform ? UNITS_PER_GRID : BARE_UNITS_PER_GRID);
  const shadow: Mark = {
    tag: "ellipse",
    attributes: { cx: 3, cy: 2, rx: 31, ry: 21 * frame.down, opacity: 0.16 },
    fill: 100,
    stroke: "none",
  };
  const { hull, ...drawing } = build(kind, icon, view.elevation);
  const base = [
    ...(platform
      ? block(frame, {
          halfWidth: PLATFORM.half,
          halfDepth: PLATFORM.half,
          bottom: -PLATFORM.height,
          top: 0,
        })
      : []),
    ...(platform && proposed ? bands(frame, PLATFORM.half, 0) : []),
    shadow,
  ];
  const x = floor.x;
  const y = floor.y - (platform ? PLATFORM.height * frame.up * scale : 0);
  const onScreen = (p: Point): Point => ({ x: x + p.x * scale, y: y + p.y * scale });
  const outline = convexHull([...outlineOf(base, LINE_WIDTH), ...hull]);
  const lifted = hull.map((p) => ({ x: p.x, y: p.y - MAX_LIFT }));
  return {
    ...drawing,
    x,
    y,
    scale,
    base,
    outline: outline.map(onScreen),
    reach: convexHull([...outline, ...lifted]).map(onScreen),
  };
};
