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
export const ZoomOutIcon = () => <Svg><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5M8 11h6" /></Svg>;
export const ChevronIcon = () => <Svg width={14} height={14}><path d="m9 18 6-6-6-6" /></Svg>;
export const MenuIcon = () => <Svg><path d="M4 6h16M4 12h16M4 18h16" /></Svg>;
export const CopyIcon = () => <Svg width={14} height={14}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></Svg>;
export const CheckIcon = () => <Svg width={14} height={14}><path d="M20 6 9 17l-5-5" /></Svg>;
export const GalleryIcon = () => <Svg><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></Svg>;
export const ExpandIcon = () => <Svg><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" /></Svg>;
export const InfoIcon = () => <Svg><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></Svg>;
export const PhoneIcon = () => <Svg><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></Svg>;
export const MailIcon = () => <Svg><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></Svg>;
export const ChatIcon = () => <Svg><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12" /></Svg>;
export const SoundOnIcon = () => <Svg><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" /></Svg>;
export const SoundOffIcon = () => <Svg><path d="M4 9v6h4l5 4V5L8 9z" /><path d="m17 9.5 5 5M22 9.5l-5 5" /></Svg>;
export const PlayIcon = () => <Svg><path d="M7 4v16l13-8z" /></Svg>;
export const TourIcon = () => <Svg><ellipse cx="12" cy="12" rx="9" ry="4" /><path d="M12 3a4 9 0 0 1 0 18M12 3a4 9 0 0 0 0 18" /></Svg>;
export const SofaIcon = () => <Svg><path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3" /><path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3zM6 18v2M18 18v2" /></Svg>;
export const PlanIcon = () => <Svg><rect x="3" y="3" width="18" height="18" rx="1" /><path d="M3 12h8v9M11 3v5M15 12h6" /></Svg>;
export const CubeIcon = () => <Svg><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z" /><path d="m4 7.5 8 4.5 8-4.5M12 12v9" /></Svg>;
export const FileIcon = () => <Svg><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" /><path d="M14 3v5h5" /></Svg>;
export const SwitchIcon = () => <Svg><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" /></Svg>;
export const PrevIcon = () => <Svg><path d="m15 18-6-6 6-6" /></Svg>;
export const NextIcon = () => <Svg><path d="m9 18 6-6-6-6" /></Svg>;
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
export const MoonIcon = () => <Svg><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5" /></Svg>;
