import { expect, it } from "vitest";
import { insideLength } from "../../../checks/geometry.ts";
import { ANGLE_ELEVATIONS, ANGLES } from "../../../schema/config.ts";
import { lucideIcon } from "../../../schema/icons.ts";
import { emblem, HOSTS } from "./emblem.ts";
import { iconShape } from "./icon.ts";
import { KIND_OBJECTS } from "./kinds.ts";
import { frameOf, LINE_WIDTH } from "./marks.ts";
import { outlineOf } from "./outline.ts";

it("fits a shield on the host and leaves intricate symbols for the tag", () => {
  for (const angle of ANGLES) {
    const elevation = ANGLE_ELEVATIONS[angle];
    const frame = frameOf({ scale: 24, originX: 0, originY: 0, elevation });
    const badge = emblem(frame, "actor", iconShape(lucideIcon("workflow") ?? []));
    if (!badge) throw Error("missing badge");
    const head = KIND_OBJECTS.actor(frame, "user").marks.at(-1);
    if (!head) throw Error("missing head");
    const face = outlineOf([head], LINE_WIDTH);
    const rim = outlineOf(badge.marks, LINE_WIDTH);
    expect(insideLength([...rim, ...rim.slice(0, 1)], face)).toBe(0);
    for (const kind of HOSTS) {
      const shield = emblem(frame, kind, iconShape(lucideIcon("shield-check") ?? []));
      if (!shield) throw Error("missing shield");
      expect(shield.stamp).toBeDefined();
      expect(
        Math.max(...outlineOf(shield.marks, LINE_WIDTH).map((p) => Math.abs(p.x))),
      ).toBeLessThan(47);
      expect(emblem(frame, kind, iconShape(lucideIcon("fingerprint") ?? []))).toBeUndefined();
    }
  }
});
