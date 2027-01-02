import type { NodeKind } from "../../../schema/graph.ts";

/** What an icon can turn a service or an external node into. */
export type SemanticObject =
  | "envelope"
  | "card"
  | "window"
  | "code"
  | "disk"
  | "magnifier"
  | "padlock"
  | "bell"
  | "chip";

/** What a node is drawn as: its kind's own shape, or the thing its icon shows. */
export type ObjectName = NodeKind | SemanticObject;

/** Handcrafted drawings take precedence over generated icon geometry. */
export const ICON_OBJECTS: ReadonlyMap<string, SemanticObject> = new Map([
  ["mail", "envelope"],
  ["mail-open", "envelope"],
  ["credit-card", "card"],
  ["app-window", "window"],
  ["panels-top-left", "window"],
  ["code", "code"],
  ["code-xml", "code"],
  ["hard-drive", "disk"],
  ["search", "magnifier"],
  ["lock", "padlock"],
  ["lock-keyhole", "padlock"],
  ["shield-check", "padlock"],
  ["bell", "bell"],
  ["cpu", "chip"],
  ["brain-circuit", "chip"],
]);

export const followsIcon = (kind: NodeKind) => kind === "service" || kind === "external";

/**
 * The built-in drawing, before considering a custom icon. Only services and external nodes follow
 * their icon: the same thing can belong to the app or to an outside provider,
 * and the node's colour tells which. The other kinds mean something already.
 */
export const objectOf = (kind: NodeKind, icon: string): ObjectName =>
  followsIcon(kind) ? (ICON_OBJECTS.get(icon) ?? kind) : kind;
