/**
 * The office tower in videos/rotating-building-2.mp4 (1920×1080 after
 * build.mjs), measured by hand on its frames as a row of faces (lib/orbit.mjs,
 * shape "faces"). Per key frame, left to right: the left edge of the logo
 * face (in view from ~frame 600), the corner to the terrace face, the corner
 * to the long face (out of view by ~frame 600) and its right edge (off the
 * frame before ~frame 150: extrapolated). Each as [x, top slab y, y two
 * floors lower] in px; only the top floors are in the shot.
 */
const W = 1920, H = 1080, FLOORS = 8;
const KEYS = [
  [0, [[677, 507, 773], [677, 507, 773], [755, 507, 770], [2210, 503, 687]]],
  [120, [[633, 500, 740], [633, 500, 740], [813, 500, 753], [1890, 493, 667]]],
  [240, [[503, 493, 747], [503, 493, 747], [847, 496, 749], [1573, 483, 627]]],
  [360, [[427, 496, 704], [427, 496, 704], [927, 496, 744], [1297, 491, 640]]],
  [480, [[297, 500, 700], [297, 500, 700], [907, 504, 693], [950, 500, 690]]],
  [600, [[317, 500, 704], [317, 500, 704], [957, 500, 693], [960, 500, 693]]],
  [705, [[140, 456, 616], [427, 500, 704], [1000, 496, 687], [1000, 496, 687]]],
];
const x = (v) => +((v / W) * 100).toFixed(2), y = (v) => +((v / H) * 100).toFixed(2);

/** @type {import("../../../lib/orbit.mjs").Tower} */
export const TOWER_2 = {
  shape: "faces",
  floors: FLOORS,
  spacing: 1,
  keys: KEYS.map(([frame, corners]) => ({
    frame,
    corners: corners.map(([cx, top, two]) => [x(cx), y(top), y(top + ((two - top) / 2) * FLOORS)]),
  })),
};
export const SIZE_2 = [W, H];
