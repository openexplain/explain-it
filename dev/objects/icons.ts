import { drawDiagram } from "../../src/engine/diagram/draw.ts";
import { element } from "../../src/engine/iso/element.ts";
import { drawObject } from "../../src/engine/iso/object-svg.ts";
import { HOSTS } from "../../src/engine/iso/objects/emblem.ts";
import { iconShape } from "../../src/engine/iso/objects/icon.ts";
import { nodeObject } from "../../src/engine/iso/objects/object.ts";
import { objectOf } from "../../src/engine/iso/objects/select.ts";
import { positionOf } from "../../src/engine/iso/sizes.ts";
import { themeFor } from "../../src/engine/theme/theme.ts";
import { NUMBERED_CATEGORIES } from "../../src/schema/colours.ts";
import { ANGLE_ELEVATIONS, ANGLES, DEFAULT_CONFIG } from "../../src/schema/config.ts";
import type { NodeKind } from "../../src/schema/graph.ts";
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
type Sample = readonly [string, NodeKind, string, number, number];
const upload: Sample[] = [
  ["User", "actor", "user", 0, 2],
  ["Web app", "service", "app-window", 1, 1],
  ["Identity", "external", "fingerprint", 2, 0],
  ["API", "service", "server", 2, 2],
  ["Workflow", "service", "workflow", 3, 1],
  ["Database", "database", "database", 3, 3],
  ["Storage", "external", "cloud", 4, 0],
  ["Webhook", "service", "webhook", 4, 2],
  ["Email", "service", "mail", 5, 1],
];
const category = (i: number) => NUMBERED_CATEGORIES[i % NUMBERED_CATEGORIES.length] ?? "accent";
function example(id: string, samples: Sample[], links: [number, number][], crowded = false) {
  const container = required(document.querySelector<HTMLElement>(`#${id}`), id);
  const key = (i: number) => `${id}-${i}`;
  const nodes = samples.map(([label, kind, icon], i) => ({
    id: key(i),
    label,
    kind,
    icon,
    category: category(i),
  }));
  const positions = Object.fromEntries(
    samples.map(([, kind, , x, y], i) => [
      key(i),
      positionOf(kind, { x: (x + y) * 4, y: (y - x) * 4 }),
    ]),
  );
  const edges = links.map(([a, b], i) => ({ id: `line-${i}`, from: key(a), to: key(b) }));
  const angle = ANGLES.find((a) => a === angles.value) ?? "isometric";
  const { box } = drawDiagram(container, {
    config: { ...DEFAULT_CONFIG, angle },
    graph: { version: 1, title: id, nodes, edges, zones: [] },
    layout: {
      version: 1,
      positions,
      overrides: {},
      routes: Object.fromEntries(edges.map((e) => [e.id, null])),
    },
    notes: { status: crowded ? Object.fromEntries(nodes.map((n) => [n.id, "new" as const])) : {} },
  });
  container
    .querySelector("svg")
    ?.setAttribute("viewBox", [box.x, box.y, box.width, box.height].join(" "));
}
function draw() {
  const mode =
    document.querySelector<HTMLSelectElement>("#theme")?.value === "dark" ? "dark" : "light";
  const theme = themeFor("default", mode);
  if (!theme.ok) throw Error("Missing default theme");
  for (const [k, v] of Object.entries(theme.value.tokens)) document.body.style.setProperty(k, v);
  main.replaceChildren();
  example("upload", upload, [
    [0, 1],
    [1, 2],
    [1, 3],
    [3, 4],
    [3, 5],
    [4, 6],
    [4, 7],
    [7, 8],
  ]);
  example(
    "attached",
    HOSTS.map((kind, i) => [kind, kind, "shield-check", i, 0]),
    [],
  );
  example(
    "crowded",
    HOSTS.map((kind, i) => [kind, kind, "fingerprint", i, i % 2]),
    HOSTS.slice(1).map((_, i) => [i, i + 1]),
    true,
  );
  const samples = [
    ...names.map((name) => ({ name, host: undefined })),
    ...HOSTS.flatMap((host) => ["shield-check", "fingerprint"].map((name) => ({ host, name }))),
  ];
  for (const [i, { name, host }] of samples.entries()) {
    const icon = required(lucideIcon(name), name);
    const choice = iconShape(icon);
    const card = document.createElement("article");
    main.append(card);
    card.style.setProperty("--cat", `var(--cat-${category(i)})`);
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
    const angle = ANGLES.find((a) => a === angles.value) ?? "isometric";
    const view = { scale: 24, originX: 0, originY: 0, elevation: ANGLE_ELEVATIONS[angle] };
    const kind = host ?? "service";
    const object = nodeObject({ kind, icon: name, centre: { x: 0, y: 0 } }, view, {
      platform: true,
    });
    const fixed = objectOf(kind, name) !== kind;
    const [style, why] = host
      ? object.tagIcon
        ? ["name tag", "See detailed symbols above"]
        : ["attached", "Room beside the host"]
      : fixed
        ? ["existing object", objectOf(kind, name)]
        : [choice.style, choice.reason];
    for (const width of [162, 76]) {
      const svg = element("svg", { width, height: width, viewBox: "-64 -77 128 128" }, card);
      drawObject(svg, object, `study-${i}-${width}`);
    }
    const reason = document.createElement("small");
    reason.textContent = why;
    card.append(style, reason);
  }
  document.body.dataset.ready = "true";
}
document.querySelector("form")?.addEventListener("change", draw);
draw();
