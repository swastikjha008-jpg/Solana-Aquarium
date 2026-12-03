/**
 * Original top-down pool-toy artwork. One source of truth: React icons (landing, legend) and the
 * canvas engine's pre-rendered sprite cache both use these strings. Static constants only, never
 * built from transaction data. Toys face "up" (-y). No gradients/clipPaths, so ids never collide.
 */
export type ToyKind = "ball" | "duck" | "ring" | "large" | "float" | "bubbles";

const EDGE = 'stroke="rgba(18,58,107,.3)" stroke-width="1.6"';
const HI = (cx: number, cy: number, rx: number, ry: number, rot = -35, o = 0.55) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} ${cy})" fill="#fff" opacity="${o}"/>`;

const R = 44;
const pt = (deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [50 + R * Math.cos(a), 50 + R * Math.sin(a)].map((n) => n.toFixed(2));
};
const wedge = (a: number, b: number, fill: string) => {
  const [x1, y1] = pt(a);
  const [x2, y2] = pt(b);
  return `<path d="M50 50 L${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2} Z" fill="${fill}"/>`;
};
const BALL_FILLS = ["#F59B7C", "#FFFFFF", "#F8D34F", "#FFFFFF", "#4DA3DB", "#FFFFFF"];

const ball =
  BALL_FILLS.map((f, i) => wedge(-90 + i * 60, -30 + i * 60, f)).join("") +
  `<circle cx="50" cy="50" r="${R}" fill="none" ${EDGE}/>` +
  `<circle cx="50" cy="50" r="7" fill="#fff" ${EDGE}/>` +
  HI(36, 30, 14, 7);

const duck =
  `<path d="M50 90 L41 80 L59 80 Z" fill="#F2C230"/>` +
  `<ellipse cx="50" cy="58" rx="25" ry="31" fill="#F8D34F" ${EDGE}/>` +
  `<path d="M30 56 q-4 14 6 24 M70 56 q4 14 -6 24" fill="none" stroke="#E2B519" stroke-width="3" stroke-linecap="round"/>` +
  `<circle cx="50" cy="28" r="16" fill="#F8D34F" ${EDGE}/>` +
  `<ellipse cx="50" cy="10.5" rx="8" ry="5.5" fill="#F2994A" ${EDGE}/>` +
  `<circle cx="43" cy="24" r="2.4" fill="#123A6B"/><circle cx="57" cy="24" r="2.4" fill="#123A6B"/>` +
  HI(40, 44, 10, 6, -30, 0.5);

const ring =
  `<circle cx="50" cy="50" r="32" fill="none" stroke="#2E7CC0" stroke-width="24"/>` +
  `<circle cx="50" cy="50" r="32" fill="none" stroke="#fff" stroke-width="24" pathLength="100" stroke-dasharray="6.25 6.25"/>` +
  `<circle cx="50" cy="50" r="44" fill="none" ${EDGE}/><circle cx="50" cy="50" r="20" fill="none" ${EDGE}/>` +
  `<path d="M22 34 A32 32 0 0 1 40 20" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".65"/>`;

const TUBE = (y: number, fill: string, h = 15) =>
  `<rect x="24" y="${y}" width="52" height="${h}" rx="7.5" fill="${fill}" ${EDGE}/>`;
const large =
  `<rect x="30" y="3" width="40" height="17" rx="8.5" fill="#F8D34F" ${EDGE}/>` +
  [22, 38, 54, 70].map((y, i) => TUBE(y, i % 2 ? "#F59B7C" : "#FFFFFF", 16)).join("") +
  TUBE(86, "#7FC6E6", 11) +
  `<rect x="30" y="3" width="40" height="17" rx="8.5" fill="none" ${EDGE}/>` +
  HI(38, 30, 5, 18, 0, 0.5);

const float =
  [18, 31, 44, 57].map((x, i) => `<rect x="${x}" y="8" width="14.5" height="84" rx="7" fill="${i % 2 ? "#FFFFFF" : "#2E7CC0"}" ${EDGE}/>`).join("") +
  HI(26, 30, 4, 18, 0, 0.55);

const bubbles =
  `<circle cx="42" cy="58" r="22" fill="#F59B7C" fill-opacity=".28" stroke="#F59B7C" stroke-width="3"/>` +
  `<circle cx="74" cy="30" r="13" fill="#F59B7C" fill-opacity=".28" stroke="#F59B7C" stroke-width="3"/>` +
  `<circle cx="30" cy="22" r="7" fill="#F59B7C" fill-opacity=".28" stroke="#F59B7C" stroke-width="2.5"/>` +
  `<ellipse cx="34" cy="49" rx="6" ry="3.5" transform="rotate(-35 34 49)" fill="#fff" opacity=".7"/>`;

export const TOY_INNER: Record<ToyKind, string> = { ball, duck, ring, large, float, bubbles };

export function toySvgString(kind: ToyKind): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="256" height="256">${TOY_INNER[kind]}</svg>`;
}

export const TOY_LABEL: Record<ToyKind, { name: string; note: string }> = {
  ball: { name: "Beach ball", note: "Small SOL transfers (under 1 SOL)" },
  duck: { name: "Rubber duck", note: "Moderate SOL transfers (1 to 10 SOL)" },
  ring: { name: "Swim ring", note: "Larger SOL transfers (10 to 100 SOL)" },
  large: { name: "Big inflatable", note: "Very large SOL transfers (100+ SOL)" },
  float: { name: "Striped float", note: "Token swaps and other token activity" },
  bubbles: { name: "Coral bubbles", note: "Failed transactions" },
};
