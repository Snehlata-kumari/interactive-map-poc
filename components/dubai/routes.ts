/** Where the Dubai Explorer lives. Its data also makes the Verdes by Haven POC (scripts/pocs/verdes-by-haven/build.mts). */
export const BASE = "/poc/dubai-explorer";

/** Every Dubai scene has its own URL; each click goes one level deeper. */
export const ROUTES: {
  uae: string; palm: string; wide: string; marina: string;
  building: (id: string) => string;
  floor: (id: string, floor: number) => string;
  apartment: (id: string, unit: number) => string;
  vr: (id: string, unit: number) => string;
  plot: (id: string, unit: number, room?: string) => string;
} = {
  uae: BASE,
  palm: `${BASE}/palm-jumeirah`,
  wide: `${BASE}/palm-jumeirah/wide-view`,
  marina: `${BASE}/dubai-marina`,
  building: (id: string) => `${BASE}/dubai-marina/${id}`,
  floor: (id: string, floor: number) => `${BASE}/dubai-marina/${id}/floor-${floor}`,
  apartment: (id: string, unit: number) => `${BASE}/dubai-marina/${id}/floor-${Math.floor(unit / 100)}/apartment-${unit}`,
  vr: (id: string, unit: number) => `${ROUTES.apartment(id, unit)}/vr`,
  plot: (id: string, unit: number, room?: string) => `${ROUTES.apartment(id, unit)}/plot${room ? `/${room}` : ""}`,
};

/** Shared look of the glass buttons and panels over the photos. */
export const GLASS = "whitespace-nowrap rounded-xl border border-white/20 bg-[#071c27]/65 text-white shadow-lg shadow-black/10 backdrop-blur-xl transition hover:bg-[#071c27]/85 focus-visible:outline-white";
