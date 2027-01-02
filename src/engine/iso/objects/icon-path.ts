/** The commands in bundled Lucide paths. Spell out repeats and put each
 * number in its own token, including arc flags (e.g. "011.2" means 0 1 1.2).
 * The outline reader and the SVG export then see the same coordinates. */
const counts: Readonly<Record<string, number>> = {
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  A: 7,
  C: 6,
  S: 4,
  Q: 4,
  T: 2,
};

export const absolutePath = (path: string): string | undefined => {
  let rest = path.trim();
  let x = 0,
    y = 0,
    startX = 0,
    startY = 0;
  let command = "";
  let control: readonly number[] | undefined;
  const result: string[] = [];
  while (rest) {
    const letter = /^[a-z]/i.exec(rest);
    if (letter) {
      command = letter[0];
      rest = rest.slice(1).trimStart();
    }
    const key = command.toUpperCase();
    if (key === "Z") {
      result.push("Z");
      x = startX;
      y = startY;
      command = "";
      control = undefined;
      continue;
    }
    const count = counts[key];
    if (!count) return undefined;
    const args: number[] = [];
    for (let i = 0; i < count; i++) {
      const pattern =
        key === "A" && (i === 3 || i === 4) ? /^[01]/ : /^[+-]?(?:\d*\.?\d+)(?:e[+-]?\d+)?/i;
      const token = pattern.exec(rest);
      if (!token) return undefined;
      args.push(Number(token[0]));
      rest = rest.slice(token[0].length).replace(/^[,\s]+/, "");
    }
    if (key === "A" && args[2] !== 0) return undefined;
    const relative = command !== key;
    const values = args.map((n, i) => {
      if (!relative || (key === "A" && i < 5)) return n;
      const vertical = key === "V" || (key === "A" ? i === 6 : i % 2 === 1);
      return n + (vertical ? y : x);
    });
    if (key === "T") values.unshift(2 * x - (control?.[0] ?? x), 2 * y - (control?.[1] ?? y));
    control = key === "T" || key === "Q" ? values : undefined;
    const code = key === "T" ? "Q" : key;
    result.push(code + values.map((n) => Number(n.toFixed(6))).join(" "));
    if (key !== "V") x = values.at(key === "H" ? -1 : -2) ?? x;
    if (key !== "H") y = values.at(-1) ?? y;
    if (key === "M") {
      startX = x;
      startY = y;
      command = relative ? "l" : "L";
    }
  }
  return result.join("") || undefined;
};
