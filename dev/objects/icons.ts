import { element } from "../../src/engine/iso/element.ts";
import { drawObject } from "../../src/engine/iso/object-svg.ts";
import { emblem, HOSTS } from "../../src/engine/iso/objects/emblem.ts";
import { iconShape } from "../../src/engine/iso/objects/icon.ts";
import { frameOf } from "../../src/engine/iso/objects/marks.ts";
import { nodeObject } from "../../src/engine/iso/objects/object.ts";
import { iconDrawing } from "../../src/engine/iso/objects/relief.ts";
import { themeFor } from "../../src/engine/theme/theme.ts";
import { NUMBERED_CATEGORIES } from "../../src/schema/colours.ts";
import { ANGLE_ELEVATIONS, ANGLES } from "../../src/schema/config.ts";
import { LUCIDE_GRID, LUCIDE_STROKE, lucideIcon } from "../../src/schema/icons.ts";
import { required } from "./drawing.ts";

const names = [
  "cloud",
  "workflow",
  "webhook",
  "fingerprint",
  "shield-check",
  "key-round",
  "rocket",
  "network",
  "heart",
  "zap",
  "cloud-rain",
  "can",
  "bot",
  "globe",
  "image",
];
const main = required(document.querySelector("main"), "gallery");
const angles = required(document.querySelector<HTMLSelectElement>("#angle"), "angle");
for (const name of ANGLES) angles.add(new Option(name, name));
function draw() {
  const mode =
    document.querySelector<HTMLSelectElement>("#theme")?.value === "dark" ? "dark" : "light";
  const theme = themeFor("default", mode);
  if (!theme.ok) throw Error("Missing default theme");
  for (const [k, v] of Object.entries(theme.value.tokens)) document.body.style.setProperty(k, v);
  main.replaceChildren();
  const samples = [
    ...names.map((name) => ({ name, host: undefined })),
    ...HOSTS.flatMap((host) => ["shield-check", "fingerprint"].map((name) => ({ host, name }))),
  ];
  for (const [i, { name, host }] of samples.entries()) {
    const icon = required(lucideIcon(name), name);
    const choice = iconShape(icon);
    const card = document.createElement("article");
    main.append(card);
    card.style.setProperty(
      "--cat",
      `var(--cat-${NUMBERED_CATEGORIES[i % NUMBERED_CATEGORIES.length]})`,
    );
    const text = document.createElement("strong");
    text.textContent = host ?? name;
    card.append(text);
    const raw = element(
      "svg",
      {
        width: 28,
        height: 28,
        viewBox: `0 0 ${LUCIDE_GRID} ${LUCIDE_GRID}`,
        stroke: "var(--cat)",
        fill: "none",
        "stroke-width": LUCIDE_STROKE,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      },
      card,
    );
    for (const [tag, a] of icon) element(tag, a, raw);
    let style: string = choice.style,
      why = choice.reason;
    const angle = ANGLES.find((a) => a === angles.value) ?? "isometric";
    for (const width of [162, 76]) {
      const svg = element("svg", { width, height: width, viewBox: "-64 -77 128 128" }, card);
      const view = { scale: 24, originX: 0, originY: 0, elevation: ANGLE_ELEVATIONS[angle] };
      const base = nodeObject({ kind: "queue", icon: "layers", centre: { x: 0, y: 0 } }, view, {
        platform: true,
      });
      let drawing = iconDrawing(frameOf(view), choice);
      if (host) {
        const plate = emblem(frameOf(view), host, choice);
        const fixed = nodeObject({ kind: host, icon: "", centre: { x: 0, y: 0 } }, view, {
          platform: true,
        });
        drawing = {
          ...fixed,
          marks: [...fixed.marks, ...(plate?.marks ?? [])],
          ...(plate?.stamp ? { stamp: plate.stamp } : {}),
        };
        style = plate ? "attached" : "name tag";
        why = plate ? "Room beside the host" : "Fine details";
      }
      drawObject(svg, { ...base, ...drawing }, `study-${i}-${width}`);
    }
    const reason = document.createElement("small");
    reason.textContent = why;
    card.append(style, reason);
  }
  document.body.dataset.ready = "true";
}
document.querySelector("form")?.addEventListener("change", draw);
draw();
