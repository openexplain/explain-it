import { element } from "../../src/engine/iso/element.ts";
import { iconShape } from "../../src/engine/iso/objects/icon.ts";
import { themeFor } from "../../src/engine/theme/theme.ts";
import { NUMBERED_CATEGORIES } from "../../src/schema/colours.ts";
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
function draw() {
  const mode =
    document.querySelector<HTMLSelectElement>("#theme")?.value === "dark" ? "dark" : "light";
  const theme = themeFor("default", mode);
  if (!theme.ok) throw Error("Missing default theme");
  for (const [k, v] of Object.entries(theme.value.tokens)) document.body.style.setProperty(k, v);
  main.replaceChildren();
  for (const [i, name] of names.entries()) {
    const icon = required(lucideIcon(name), name);
    const choice = iconShape(icon);
    const card = document.createElement("article");
    main.append(card);
    card.style.setProperty(
      "--cat",
      `var(--cat-${NUMBERED_CATEGORIES[i % NUMBERED_CATEGORIES.length]})`,
    );
    const text = document.createElement("strong");
    text.textContent = name;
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
    const reason = document.createElement("small");
    reason.textContent = choice.reason;
    card.append(choice.style, reason);
  }
  document.body.dataset.ready = "true";
}
document.querySelector("form")?.addEventListener("change", draw);
draw();
