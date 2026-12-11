/**
 * SVG sprites drawn in metres, front towards −y (boats: towards +x). The simulation scales them into
 * the photo's perspective. Colours are sampled from traffic in the photo, slightly hazed.
 */
const NS = "http://www.w3.org/2000/svg";
type Attrs = Record<string, string | number>;

export function el(tag: string, attrs: Attrs, parent?: Element) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  parent?.appendChild(node);
  return node;
}

const GLASS = "#141a21";
const pick = <T,>(items: [T, number][]) => {
  let r = Math.random() * items.reduce((s, [, w]) => s + w, 0);
  for (const [item, w] of items) if ((r -= w) <= 0) return item;
  return items[0][0];
};
const CAR_COLOURS: [string, number][] = [
  ["#f1f1ed", 30], ["#e3e0d6", 8], ["#b9bdc2", 14], ["#7b8087", 9], ["#202327", 14],
  ["#2b3e5c", 5], ["#8c2c27", 4], ["#c8b48e", 4], ["#4c3c30", 3], ["#efe3c6", 4], ["#31493b", 2],
];
const CLOTHES: [string, number][] = [
  ["#f4f2ec", 26], ["#1d1f24", 18], ["#2c3e5a", 10], ["#c9b38f", 10], ["#8f9aa6", 8],
  ["#a3332c", 6], ["#6d8fb4", 8], ["#3d5a45", 5], ["#e8d9b0", 9],
];

export type VehicleKind = "car" | "suv" | "van" | "bus";
export const VEHICLE_LENGTH: Record<VehicleKind, number> = { car: 4.6, suv: 4.9, van: 5.4, bus: 12 };

/** Body + its ground shadow (separate, so the shadow keeps the sun's direction when the body turns). */
export function vehicle(kind: VehicleKind, shadowLayer: Element, bodyLayer: Element) {
  const L = VEHICLE_LENGTH[kind];
  const W = kind === "bus" ? 2.55 : kind === "car" ? 1.8 : 1.95;
  const colour = kind === "bus" ? "#f3f3f0" : kind === "van" ? pick([["#f1f1ed", 6], ["#b9bdc2", 2]]) : pick(CAR_COLOURS);
  const shadow = el("rect", { x: -W / 2 - 0.05, y: -L / 2, width: W + 0.1, height: L + 0.1, rx: 0.6, fill: "#0a0d10", opacity: 0.34 }, shadowLayer);
  const g = el("g", {}, bodyLayer);
  el("rect", { x: -W / 2, y: -L / 2, width: W, height: L, rx: kind === "bus" ? 0.45 : 0.6, fill: colour }, g);
  if (kind === "bus") {
    el("rect", { x: -W / 2 + 0.12, y: -L / 2 + 0.4, width: W - 0.24, height: 0.9, rx: 0.3, fill: GLASS, opacity: 0.8 }, g);
    for (const y of [-2.5, 1.2]) el("rect", { x: -0.7, y, width: 1.4, height: 2, rx: 0.2, fill: "#d9dbd9" }, g);
  } else {
    const roofEnd = kind === "van" ? L / 2 - 0.5 : 1.15;
    el("rect", { x: -W / 2 + 0.15, y: -L / 2 + 0.95, width: W - 0.3, height: 0.75, rx: 0.2, fill: GLASS, opacity: 0.85 }, g);
    if (kind !== "van") el("rect", { x: -W / 2 + 0.2, y: roofEnd, width: W - 0.4, height: 0.55, rx: 0.18, fill: GLASS, opacity: 0.8 }, g);
    el("rect", { x: -W / 2 + 0.18, y: -L / 2 + 1.75, width: (W - 0.36) / 2, height: roofEnd - (-L / 2 + 1.75), fill: "#ffffff", opacity: 0.1 }, g);
    el("rect", { x: -W / 2, y: -L / 2, width: W, height: L, rx: 0.6, fill: "url(#palm-car-shade)" }, g);
    for (const x of [-W / 2 + 0.1, W / 2 - 0.45]) el("rect", { x, y: L / 2 - 0.2, width: 0.35, height: 0.14, fill: "#b3262a" }, g);
  }
  return { shadow, body: g, length: L };
}

/** Three-car monorail train (≈ 39 m) seen from above: pale grey roof, roof gear, dark side windows. */
export function train(shadowLayer: Element, bodyLayer: Element) {
  const W = 3, car = 12.4, gap = 0.6, L = car * 3 + gap * 2;
  const shadow = el("rect", { x: -W / 2, y: -L / 2, width: W, height: L, rx: 1.2, fill: "#0a0d10", opacity: 0.3 }, shadowLayer);
  const g = el("g", {}, bodyLayer);
  for (let i = 0; i < 3; i++) {
    const y = -L / 2 + i * (car + gap);
    el("rect", { x: -W / 2, y, width: W, height: car, rx: i === 1 ? 0.35 : 1.3, fill: "#d9dcdb" }, g);
    for (const x of [-W / 2, W / 2 - 0.28]) el("rect", { x, y: y + 1.1, width: 0.28, height: car - 2.2, fill: "#3a4148", opacity: 0.55 }, g);
    for (const dy of [2.4, car - 4.4]) el("rect", { x: -0.8, y: y + dy, width: 1.6, height: 2, rx: 0.25, fill: "#b9bdbd" }, g);
    el("rect", { x: -W / 2, y, width: W, height: car, rx: i === 1 ? 0.35 : 1.3, fill: "url(#palm-car-shade)" }, g);
  }
  return { shadow, body: g, length: L };
}

/** A motor boat heading +x, with its foam and V-shaped wake trailing behind. */
export function boat(parent: Element, length: number) {
  const g = el("g", {}, parent);
  const L = length, W = L * 0.32, D = 80;
  el("polygon", { points: `${-L / 2},0 ${-L / 2 - D},${-D * 0.36} ${-L / 2 - D},${D * 0.36}`, fill: "url(#palm-wake)", opacity: 0.55 }, g);
  el("polygon", { points: `${-L / 2},${-W * 0.3} ${-L / 2 - D * 0.45},0 ${-L / 2},${W * 0.3}`, fill: "url(#palm-wake)", opacity: 0.8 }, g);
  el("ellipse", { cx: -L / 2, cy: 0, rx: L * 0.2, ry: W * 0.55, fill: "#ffffff", opacity: 0.55 }, g);
  el("path", { d: `M${-L / 2},${-W / 2}H${L * 0.2}Q${L / 2},0 ${L * 0.2},${W / 2}H${-L / 2}Z`, fill: "#f6f7f5" }, g);
  el("rect", { x: -L * 0.15, y: -W * 0.28, width: L * 0.3, height: W * 0.56, rx: W * 0.2, fill: GLASS, opacity: 0.75 }, g);
  return g;
}

/** A walker seen from above at an angle: shadow, swinging legs, body, head. */
export function person(parent: Element) {
  const g = el("g", {}, parent);
  const robe = Math.random() < 0.22;
  const clothes = robe ? (Math.random() < 0.55 ? "#f5f4ef" : "#17181b") : pick(CLOTHES);
  el("ellipse", { cx: 0.35, cy: 0.12, rx: 0.5, ry: 0.22, fill: "#0a0d10", opacity: 0.32 }, g);
  const legs = el("g", {}, g);
  const left = el("ellipse", { cx: -0.11, cy: 0, rx: 0.08, ry: 0.16, fill: robe ? clothes : "#2a2c31" }, legs);
  const right = el("ellipse", { cx: 0.11, cy: 0, rx: 0.08, ry: 0.16, fill: robe ? clothes : "#2a2c31" }, legs);
  el("ellipse", { cx: 0, cy: robe ? -0.45 : -0.55, rx: 0.25, ry: robe ? 0.55 : 0.4, fill: clothes }, g);
  el("circle", { cx: 0, cy: -1.05, r: 0.13, fill: robe && clothes === "#f5f4ef" ? "#f0eee8" : "#2b211b" }, g);
  return { g, legs, left, right };
}
