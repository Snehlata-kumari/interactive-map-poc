import { Furniture } from "./furniture";
import type { Plan, RoomKind } from "./plans";
import { ROOM_INFO } from "./rooms";

const PAD = 0.7;
const WALL = "#23313a";
const dims = ([, , w, h]: number[]) => `${w.toFixed(1)} × ${h.toFixed(1)} m`;
/** Where the room name sits (share of the room's height), clear of the furniture. */
const LABEL_AT: Partial<Record<RoomKind, number>> = { living: 0.3, studio: 0.3, master: 0.3, bedroom: 0.3, dining: 0.12, laundry: 0.72 };

/**
 * An apartment's floor plan, drawn to scale in metres. Rooms with a photo are buttons that open
 * them in "Explore plot".
 */
export function FloorPlan({ plan, title, onRoom }: { plan: Plan; title: string; onRoom: (e: React.SyntheticEvent<SVGGElement>) => void }) {
  const [W, H] = plan.size;
  const onKeyDown = (e: React.KeyboardEvent<SVGGElement>) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onRoom(e);
  };

  return (
    <svg viewBox={`${-PAD} ${-PAD - 0.5} ${W + PAD * 2} ${H + PAD * 2 + 0.5}`} className="size-full" role="group" aria-label={title}>
      <text x={W / 2} y={-0.55} textAnchor="middle" fontSize={0.3} fill="#6b7a83" letterSpacing={0.05}>↑ SEA &amp; MARINA VIEW</text>
      <rect x={-0.06} y={-0.06} width={W + 0.12} height={H + 0.12} fill="none" stroke={WALL} strokeWidth={0.3} />

      {plan.rooms.map((r) => {
        const info = ROOM_INFO[r.kind];
        const [x, y, w, h] = r.rect;
        const open = Boolean(info.photo);
        const ly = y + Math.max(0.45, h * (LABEL_AT[r.kind] ?? 0.5));
        return (
          <g
            key={r.id}
            data-id={r.id}
            role={open ? "button" : undefined}
            tabIndex={open ? 0 : undefined}
            aria-label={open ? `${r.name}, ${dims(r.rect)}. Show photo` : undefined}
            onClick={open ? onRoom : undefined}
            onKeyDown={open ? onKeyDown : undefined}
            className={open ? "group cursor-pointer outline-none" : undefined}
          >
            <rect x={x} y={y} width={w} height={h} fill={info.fill} stroke={WALL} strokeWidth={0.12} />
            <Furniture kind={r.kind} rect={r.rect} />
            {open && <rect x={x + 0.08} y={y + 0.08} width={w - 0.16} height={h - 0.16} fill="#91eee4" fillOpacity={0.35} stroke="#1aa596" strokeWidth={0.08} className="opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />}
            <text x={x + w / 2} y={ly} textAnchor="middle" fontSize={w < 2.4 ? 0.26 : 0.34} fontWeight={600} fill={WALL} className="pointer-events-none">{r.name}</text>
            <text x={x + w / 2} y={ly + 0.34} textAnchor="middle" fontSize={0.24} fill="#5d6b73" className="pointer-events-none">{dims(r.rect)}</text>
          </g>
        );
      })}

      {/* Glass doors between the balcony and the rooms behind it. */}
      <path d={`M0.4 1.6 H${W - 0.4}`} stroke="#7cc8e0" strokeWidth={0.12} strokeDasharray="0.9 0.25" />
    </svg>
  );
}
