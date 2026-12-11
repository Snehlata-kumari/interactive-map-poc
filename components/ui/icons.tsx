/** The icon set (24px stroke icons). Add new ones here, not inline. */
import type { SVGProps } from "react";

const Svg = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props} />
);

export const PlusIcon = () => <Svg><path d="M12 5v14M5 12h14" /></Svg>;
export const MinusIcon = () => <Svg><path d="M5 12h14" /></Svg>;
export const ResetIcon = () => <Svg><path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4" /></Svg>;
export const BackIcon = () => <Svg><path d="m15 18-6-6 6-6" /></Svg>;
export const CloseIcon = () => <Svg><path d="M18 6 6 18M6 6l12 12" /></Svg>;
export const FilterIcon = () => <Svg><path d="M3 5h18M6 12h12M10 19h4" /></Svg>;
export const SearchIcon = () => <Svg><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>;
export const ChevronIcon = () => <Svg width={14} height={14}><path d="m9 18 6-6-6-6" /></Svg>;
export const PlayIcon = () => <Svg><path d="M7 4.5v15l12-7.5z" fill="currentColor" /></Svg>;
export const PauseIcon = () => <Svg><path d="M8 5v14M16 5v14" strokeWidth={3} /></Svg>;
export const SkipBackIcon = () => <Svg><path d="M18 6v12l-9-6zM6 6v12" /></Svg>;
export const SkipForwardIcon = () => <Svg><path d="M6 6v12l9-6zM18 6v12" /></Svg>;
export const DroneIcon = () => (
  <Svg>
    <path d="M9 10h6v4H9zM9 10 6 7M15 10l3-3M9 14l-3 3M15 14l3 3" />
    <circle cx="5" cy="6" r="2.5" /><circle cx="19" cy="6" r="2.5" /><circle cx="5" cy="18" r="2.5" /><circle cx="19" cy="18" r="2.5" />
  </Svg>
);
/** Map category icons. The marker shell supplies the colour and Google Maps-like pin treatment. */
export const CafeIcon = () => <Svg><path d="M4 8h11v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM15 10h1a3 3 0 0 1 0 6h-1M7 4v2M11 4v2" /></Svg>;
export const MallIcon = () => <Svg><path d="M5 8h14l-1 12H6zM8 9V6a4 4 0 0 1 8 0v3M9 14h6" /></Svg>;
export const BeachIcon = () => <Svg><path d="M4 12a8 8 0 0 1 16 0Z M12 12v8M8 20h8M3 17c2 .7 4 .7 6 0s4-.7 6 0 4 .7 6 0" /></Svg>;
export const HotelIcon = () => <Svg><path d="M4 21V5h16v16M9 5V3h6v2M8 10h1M15 10h1M8 14h1M15 14h1M10 21v-3h4v3" /></Svg>;
export const WorkspaceIcon = () => <Svg><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M4 7h16v12H4zM4 11h16M10 11v2h4v-2" /></Svg>;
export const ExpandIcon = () => <Svg><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" /></Svg>;
