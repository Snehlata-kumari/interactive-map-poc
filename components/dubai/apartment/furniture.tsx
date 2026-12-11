import type { RoomKind } from "./plans";

const LINE = { fill: "#fff", stroke: "#8d9aa3", strokeWidth: 0.04 };
const DARK = { fill: "#4b5961" };

/** Simple furniture symbols for a plan room, drawn in metres inside its rect. */
export function Furniture({ kind, rect: [x, y, w, h] }: { kind: RoomKind; rect: [number, number, number, number] }) {
  const bed = (bw: number, bx = x + (w - bw) / 2) => (
    <g>
      <rect x={bx} y={y + h - 2.35} width={bw} height={2.05} rx={0.08} {...LINE} />
      <rect x={bx + 0.12} y={y + h - 0.75} width={bw / 2 - 0.18} height={0.35} rx={0.08} {...LINE} />
      <rect x={bx + bw / 2 + 0.06} y={y + h - 0.75} width={bw / 2 - 0.18} height={0.35} rx={0.08} {...LINE} />
      <path d={`M${bx} ${y + h - 1.5} h${bw}`} stroke={LINE.stroke} strokeWidth={0.04} />
      <rect x={bx - 0.55} y={y + h - 0.75} width={0.45} height={0.45} {...LINE} />
      <rect x={bx + bw + 0.1} y={y + h - 0.75} width={0.45} height={0.45} {...LINE} />
    </g>
  );
  const sofa = (sx: number, sw: number) => (
    <g>
      <rect x={sx} y={y + h - 1.05} width={sw} height={0.85} rx={0.12} {...LINE} />
      <path d={`M${sx + 0.2} ${y + h - 0.45} h${sw - 0.4}`} stroke={LINE.stroke} strokeWidth={0.04} />
      <rect x={sx + sw * 0.25} y={y + h - 2.05} width={sw * 0.5} height={0.6} rx={0.06} {...LINE} />
      <rect x={sx + sw * 0.15} y={y + 0.2} width={sw * 0.7} height={0.12} {...DARK} />
    </g>
  );
  const wc = (cx: number, cy: number) => <ellipse cx={cx} cy={cy} rx={0.2} ry={0.28} {...LINE} />;
  const basin = (bx: number, by: number) => <g><rect x={bx} y={by} width={0.6} height={0.45} rx={0.05} {...LINE} /><ellipse cx={bx + 0.3} cy={by + 0.24} rx={0.18} ry={0.13} {...LINE} /></g>;

  switch (kind) {
    case "living": return sofa(x + w * 0.15, Math.min(2.6, w * 0.6));
    case "studio": return <g>{bed(1.6, x + 0.75)}{sofa(x + w - 2.1, 1.8)}<rect x={x + 0.2} y={y + 0.2} width={1.4} height={0.55} {...LINE} /></g>;
    case "master":
    case "bedroom": return <g>{bed(Math.min(1.8, w - 1.4))}<rect x={x + 0.1} y={y + 0.25} width={0.6} height={Math.min(1.8, h * 0.45)} {...LINE} /></g>;
    case "dining": {
      const tw = Math.min(1, w * 0.4), th = Math.min(2, h * 0.45), tx = x + (w - tw) / 2, ty = y + (h - th) / 2;
      const seats = [0.2, 0.5, 0.8].flatMap((f) => [[tx - 0.5, ty + th * f - 0.2], [tx + tw + 0.1, ty + th * f - 0.2]]);
      return <g><rect x={tx} y={ty} width={tw} height={th} rx={0.06} {...LINE} />{seats.map(([cx, cy], i) => <rect key={i} x={cx} y={cy} width={0.4} height={0.4} rx={0.08} {...LINE} />)}</g>;
    }
    case "kitchen": return (
      <g>
        <rect x={x + 0.1} y={y + 0.1} width={0.65} height={h - 0.2} {...LINE} />
        <rect x={x + 0.75} y={y + h - 0.75} width={w - 0.85} height={0.65} {...LINE} />
        {[0.35, 0.65].flatMap((a) => [0.25, 0.5].map((b) => <circle key={`${a}${b}`} cx={x + 0.1 + b * 1.3} cy={y + h * a} r={0.1} {...LINE} />))}
        <rect x={x + w / 2} y={y + h - 0.6} width={0.7} height={0.4} rx={0.05} {...LINE} />
        <rect x={x + w - 0.85} y={y + 0.1} width={0.75} height={0.75} {...DARK} />
      </g>
    );
    case "bathroom": return <g><rect x={x + 0.1} y={y + 0.1} width={0.75} height={Math.min(1.7, h - 0.4)} rx={0.3} {...LINE} />{wc(x + w - 0.4, y + h - 0.45)}{basin(x + w - 0.7, y + 0.15)}</g>;
    case "ensuite": return <g><rect x={x + 0.1} y={y + 0.1} width={0.95} height={0.95} {...LINE} /><path d={`M${x + 0.1} ${y + 0.1}l0.95 0.95m0-0.95l-0.95 0.95`} stroke={LINE.stroke} strokeWidth={0.03} />{wc(x + w - 0.4, y + h - 0.45)}{basin(x + 0.15, y + h - 0.6)}</g>;
    case "laundry": return <g>{[0, 0.7].map((d) => <g key={d}><rect x={x + 0.15 + d} y={y + 0.15} width={0.6} height={0.6} {...LINE} /><circle cx={x + 0.45 + d} cy={y + 0.45} r={0.2} {...LINE} /></g>)}</g>;
    case "balcony": return <g>{[0.3, 1.3].map((d) => <circle key={d} cx={x + 0.5 + d} cy={y + h / 2} r={0.28} {...LINE} />)}<circle cx={x + 1.3} cy={y + h / 2 - 0.05} r={0.16} {...LINE} /></g>;
    case "hall": return <path d={`M${x + 0.3} ${y + h} v-0.9 a0.9 0.9 0 0 1 0.9 0.9`} fill="none" stroke={LINE.stroke} strokeWidth={0.04} />;
  }
}
