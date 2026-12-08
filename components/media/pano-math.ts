/**
 * Directions in a 360° view, matching Pano's shader: image yaw θ (from the
 * image's centre, right is +) and pitch φ ↔ a world ray (x, y, z) with
 * atan(x, −z) = θ and asin(y) = φ; the camera turns by `pitch` about x,
 * then by `yaw` about y.
 */
export interface Look { yaw: number; pitch: number; fov: number }

export const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;
/** An angle difference in degrees, folded into −180…180. */
export const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

/** Screen px of an image direction (radians), or null when behind the camera. */
export function screenOf(l: Look, yaw: number, pitch: number, w: number, h: number) {
  const wx = Math.sin(yaw) * Math.cos(pitch), wy = Math.sin(pitch), wz = -Math.cos(yaw) * Math.cos(pitch);
  const cy = Math.cos(l.yaw), sy = Math.sin(l.yaw), cp = Math.cos(l.pitch), sp = Math.sin(l.pitch);
  const x = wx * cy - wz * sy, z1 = wx * sy + wz * cy; // undo the camera's yaw
  const y = wy * cp + z1 * sp, z = -wy * sp + z1 * cp; // then its pitch
  if (z > -0.05) return null;
  const k = Math.tan(l.fov / 2), a = w / h;
  const sx = x / -z / (k * a), syy = y / -z / k;
  if (Math.abs(sx) > 1.3 || Math.abs(syy) > 1.3) return null;
  return { x: ((sx + 1) / 2) * w, y: ((1 - syy) / 2) * h };
}

/** The image direction (degrees) under a screen point. */
export function rayAt(l: Look, px: number, py: number, w: number, h: number) {
  const k = Math.tan(l.fov / 2), a = w / h;
  let x = ((px / w) * 2 - 1) * k * a, y = (1 - (py / h) * 2) * k, z = -1;
  const n = Math.hypot(x, y, z);
  x /= n; y /= n; z /= n;
  const cp = Math.cos(l.pitch), sp = Math.sin(l.pitch);
  [y, z] = [y * cp - z * sp, y * sp + z * cp];
  const cy = Math.cos(l.yaw), sy = Math.sin(l.yaw);
  [x, z] = [x * cy + z * sy, -x * sy + z * cy];
  return { yaw: toDeg(Math.atan2(x, -z)), pitch: toDeg(Math.asin(Math.max(-1, Math.min(1, y)))) };
}
