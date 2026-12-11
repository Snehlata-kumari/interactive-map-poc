/**
 * The tower in videos/rotating-building.mp4 (1080×1920 after build.mjs),
 * measured by hand on its frames: per key frame the y of the dark recess
 * under the crown (`top`, the top slab) and of the tower's foot (`bottom`,
 * below the frame from 420 on: extrapolated), and the tower's left/right
 * edges at a few heights (px). The drone circles it ~150° at a steady rate;
 * its plan is an oval (narrow side in view at frame ~360). How its floors
 * curve on screen (`bends`) is measured from the frames by bends.mjs into
 * tower-bends.json. See lib/orbit.mjs.
 */
import fs from "node:fs";
import path from "node:path";

const W = 1080, H = 1920;
const KEYS = [
  [0, 370, 1870, [[370, 276, 770], [835, 282, 766], [1180, 297, 752], [1525, 327, 716], [1860, 345, 690]]],
  [60, 366, 1880, [[366, 300, 784], [839, 320, 776], [1186, 330, 770], [1533, 340, 740], [1880, 356, 726]]],
  [120, 360, 1890, [[360, 346, 806], [851, 354, 802], [1198, 360, 790], [1544, 366, 774], [1890, 380, 760]]],
  [180, 354, 1890, [[354, 386, 824], [865, 390, 820], [1207, 394, 814], [1548, 394, 806], [1890, 410, 800]]],
  [240, 350, 1896, [[350, 430, 834], [865, 426, 826], [1207, 420, 820], [1548, 410, 830], [1890, 414, 836]]],
  [300, 336, 1890, [[336, 474, 816], [600, 474, 824], [900, 480, 810], [1200, 466, 810], [1400, 444, 836], [1600, 434, 850], [1880, 440, 856]]],
  [360, 324, 1896, [[324, 490, 802], [600, 494, 806], [900, 496, 800], [1200, 490, 814], [1400, 454, 840], [1600, 440, 854], [1880, 446, 860]]],
  [420, 314, 1914, [[314, 480, 810], [600, 474, 810], [900, 474, 810], [1200, 472, 824], [1400, 450, 850], [1600, 436, 864], [1880, 436, 864]]],
  [480, 300, 1920, [[300, 446, 834], [600, 440, 840], [900, 446, 830], [1200, 450, 830], [1400, 434, 860], [1600, 430, 876], [1880, 434, 880]]],
  [540, 294, 1934, [[294, 410, 864], [600, 404, 870], [900, 410, 866], [1200, 416, 880], [1400, 420, 890], [1600, 420, 890], [1880, 426, 894]]],
  [585, 292, 1936, [[292, 386, 880], [600, 380, 890], [900, 390, 880], [1200, 400, 880], [1400, 410, 880], [1600, 414, 890], [1880, 420, 894]]],
];
const x = (v) => +((v / W) * 100).toFixed(2), y = (v) => +((v / H) * 100).toFixed(2);

/** The tower without `bends` (what bends.mjs measures them on). @type {import("../../../lib/orbit.mjs").Tower} */
export const KEYS_ONLY = {
  floors: 40,
  ratio: 0.6,
  turn: [0, 0.252],
  spacing: 0.875,
  keys: KEYS.map(([frame, top, bottom, edges]) => ({ frame, top: y(top), bottom: y(bottom), edges: edges.map(([e, l, r]) => [y(e), x(l), x(r)]) })),
};
const BENDS = path.join(import.meta.dirname, "tower-bends.json");
/** @type {import("../../../lib/orbit.mjs").Tower} */
export const TOWER = { ...KEYS_ONLY, ...(fs.existsSync(BENDS) && { bends: JSON.parse(fs.readFileSync(BENDS, "utf8")) }) };
export const SIZE = [W, H];
