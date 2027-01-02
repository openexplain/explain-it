import type { Point } from "../../../checks/geometry.ts";
import type { IconNode } from "../../../schema/icons.ts";
import { absolutePath } from "./icon-path.ts";
import type { Mark } from "./marks.ts";
import { shapePoints } from "./outline.ts";

export type IconShape = {
  readonly style: "solid" | "raised" | "tile";
  readonly reason: string;
  readonly parts: readonly Mark[];
  readonly bodies: readonly number[];
};

/** Work on the selected drawing alone. A closed outline must cover the icon,
 * not just be a small dot or one of several details. */
export const iconShape = (icon: IconNode): IconShape => {
  const original = icon.map(([tag, attributes]) => ({ tag, attributes }));
  const tile = (reason: string, parts: readonly Mark[] = original): IconShape => ({
    style: "tile",
    parts,
    bodies: [],
    reason,
  });
  const parts: Mark[] = [];
  for (const part of original) {
    if (part.tag !== "path") {
      parts.push(part);
      continue;
    }
    const d = absolutePath(String(part.attributes.d ?? ""));
    if (!d) return tile("Unsupported path");
    parts.push({ ...part, attributes: { ...part.attributes, d } });
  }
  if (parts.some((p) => String(p.attributes.d).includes("M", 1)))
    return tile("Compound path", parts);
  if (parts.length > 6) return tile("Fine details", parts);
  const shapes = parts.map((part) => {
    const points = shapePoints(part);
    const first = points[0],
      last = points.at(-1);
    const closed =
      part.tag === "path"
        ? first && last && Math.hypot(last.x - first.x, last.y - first.y) < 0.02
        : !["line", "polyline"].includes(part.tag);
    const xs = points.map((p) => p.x),
      ys = points.map((p) => p.y);
    const left = Math.min(...xs),
      right = Math.max(...xs),
      top = Math.min(...ys),
      bottom = Math.max(...ys);
    return { points, closed, left, right, top, bottom, width: right - left, height: bottom - top };
  });
  const bodies = shapes.flatMap((s, i) => (s.closed && s.width >= 6 && s.height >= 6 ? [i] : []));
  for (const i of bodies) {
    const body = shapes[i];
    if (
      body &&
      shapes.every(
        (s) =>
          s.left >= body.left - 0.1 &&
          s.right <= body.right + 0.1 &&
          s.top >= body.top - 0.1 &&
          s.bottom <= body.bottom + 0.1,
      )
    )
      return { style: "solid", parts, bodies: [i], reason: "Enclosing silhouette" };
  }
  if (
    bodies.length >= 2 &&
    bodies.length < parts.length &&
    bodies.every((i) => bodies.every((j) => i === j || separate(shapes[i], shapes[j]))) &&
    parts.every((p, i) =>
      bodies.includes(i) ? p.tag === "rect" : p.tag === "line" || p.tag === "path",
    )
  ) {
    return { style: "solid", parts, bodies, reason: "Connected blocks" };
  }
  if (
    !bodies.length &&
    parts.length <= 3 &&
    parts.every(
      (p) => p.tag === "path" && (String(p.attributes.d).match(/[A-Z]/g)?.length ?? 0) <= 7,
    ) &&
    roomForDepth(shapes.map((s) => s.points))
  )
    return { style: "raised", parts, bodies: [], reason: "Open strokes" };
  return tile("Overlapping or dense details", parts);
};

type Box = {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
};
const separate = (a: Box | undefined, b: Box | undefined) =>
  a && b && (a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);

// At diagram size, about four Lucide units cover the stroke and its side.
// Check each free end against the other strokes. A deliberate join is fine.
const roomForDepth = (paths: readonly (readonly Point[])[]) =>
  paths.every((path) => {
    const start = path[0],
      end = path.at(-1);
    if (!start || !end || Math.hypot(start.x - end.x, start.y - end.y) < 4) return false;
    return [start, end].every((p) =>
      paths.every((other) => {
        if (path === other) return true;
        let nearest = Infinity;
        for (const [index, a] of other.entries()) {
          const b = other[index + 1];
          if (!b) continue;
          const dx = b.x - a.x,
            dy = b.y - a.y;
          const ratio = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1);
          const t = Math.min(1, Math.max(0, ratio));
          nearest = Math.min(nearest, Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t));
        }
        return nearest < 0.05 || nearest >= 3.95;
      }),
    );
  });
