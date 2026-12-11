import { GLASS } from "../routes";
import { PHOTOS, SIDES, type TowerShot, sideOf } from "./photos";

const TAB = "rounded-lg px-3 py-1.5 text-sm font-semibold transition aria-pressed:bg-white aria-pressed:text-[#071c27] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-white";
const NAME = { front: "Front", back: "Back" } as const;

/** Front (sea side) / back (canal side), then the photos of that side if there are several. */
export function ViewSwitcher({ shots, view, onView }: { shots: TowerShot[]; view: number; onView: (i: number) => void }) {
  const side = sideOf(shots[view]);
  const ofSide = shots.map((s, i) => [s, i] as const).filter(([s]) => sideOf(s) === side);
  const pick = (e: React.MouseEvent<HTMLButtonElement>) => onView(Number(e.currentTarget.dataset.index));

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div role="group" aria-label="Side of the tower" className={`flex gap-1 p-1 ${GLASS}`}>
        {SIDES.map((s) => {
          const first = shots.findIndex((o) => sideOf(o) === s);
          return (
            <button
              key={s}
              type="button"
              data-index={first}
              aria-pressed={side === s}
              disabled={first < 0}
              title={first < 0 ? "No photo of this side yet" : `${NAME[s]} view: ${s === "front" ? "the sea side" : "the canal side"}`}
              onClick={pick}
              className={TAB}
            >
              {NAME[s]}
            </button>
          );
        })}
      </div>
      {ofSide.length > 1 && (
        <div role="group" aria-label="Photo" className={`flex gap-1 p-1 ${GLASS}`}>
          {ofSide.map(([s, i]) => (
            <button key={s.photo} type="button" data-index={i} aria-pressed={view === i} onClick={pick} className={`${TAB} !px-2.5 !py-1 !text-xs`}>{PHOTOS[s.photo].label}</button>
          ))}
        </div>
      )}
    </div>
  );
}
