/** Every Dubai scene has its own URL; each click goes one level deeper. */
export const ROUTES: {
  uae: string; palm: string; wide: string; marina: string;
  building: (id: string) => string;
  floor: (id: string, floor: number) => string;
  apartment: (id: string, unit: number) => string;
  vr: (id: string, unit: number) => string;
  plot: (id: string, unit: number, room?: string) => string;
} = {
  uae: "/dubai",
  palm: "/dubai/palm-jumeirah",
  wide: "/dubai/palm-jumeirah/wide-view",
  marina: "/dubai/dubai-marina",
  building: (id: string) => `/dubai/dubai-marina/${id}`,
  floor: (id: string, floor: number) => `/dubai/dubai-marina/${id}/floor-${floor}`,
  apartment: (id: string, unit: number) => `/dubai/dubai-marina/${id}/floor-${Math.floor(unit / 100)}/apartment-${unit}`,
  vr: (id: string, unit: number) => `${ROUTES.apartment(id, unit)}/vr`,
  plot: (id: string, unit: number, room?: string) => `${ROUTES.apartment(id, unit)}/plot${room ? `/${room}` : ""}`,
};

/** Shared look of the glass buttons and panels over the photos. */
export const GLASS = "whitespace-nowrap rounded-xl border border-white/20 bg-[#071c27]/65 text-white shadow-lg shadow-black/10 backdrop-blur-xl transition hover:bg-[#071c27]/85 focus-visible:outline-white";
