/**
 * Al Metlaa Residences' façade (the team's building.jpg, 8192 × 6144): six
 * apartment stacks, each a column of floors. In photo px: x = the stack's left
 * and right edges; lines = each floor line as [y at left, y at right], top floor
 * first, then the stack's bottom on the podium roof.
 *
 * Measured from the bottom up: the top edge of every window row was found
 * across the stack's width and fitted with a straight line (median slopes,
 * so slats and reflections don't pull it), then lifted to the slab above. The
 * façade recedes to the left, so the lines fan out from the horizon (y ≈ 3010,
 * level there): above it they rise to the right, below it they fall, steeper
 * the lower they are. The slopes are smoothed along that trend per stack and
 * the podium line is the last floor's pitch below its top.
 */
export const PHOTO = [8192, 6144];

export const STACKS = [
  { id: "a", x: [3745, 4067], type: "3br", lines: [[2564,  2538], [2758,  2744], [2922,  2916], [3089,  3092], [3239,  3250], [3416,  3438], [3582,  3613], [3750,  3789], [3913,  3961], [4084,  4141], [4251,  4317]] },
  { id: "b", x: [4067, 4235], type: "1br", lines: [[2575,  2563], [2711,  2703], [2919,  2917], [3093,  3095], [3265,  3273], [3427,  3439], [3613,  3631], [3789,  3811], [3968,  3996], [4143,  4176], [4320,  4358]] },
  { id: "c", x: [4235, 4600], type: "2br", lines: [[2518,  2486], [2706,  2687], [2897,  2889], [3081,  3086], [3263,  3279], [3452,  3481], [3631,  3671], [3816,  3868], [4015,  4079], [4192,  4269], [4380,  4469]] },
  { id: "d", x: [4960, 5400], type: "2br", lines: [[2451,  2419], [2700,  2682], [2880,  2872], [3111,  3116], [3316,  3334], [3522,  3552], [3720,  3761], [3933,  3987], [4143,  4209], [4353,  4432], [4563,  4655]] },
  { id: "e", x: [5458, 5908], type: "studio", lines: [[2681,  2661], [2898,  2892], [3095,  3101], [3333,  3352], [3548,  3580], [3766,  3811], [3973,  4032], [4200,  4273], [4416,  4502], [4638,  4737]] },
  { id: "f", x: [5908, 6450], type: "3br", lines: [[2387,  2344], [2663,  2640], [2869,  2859], [3125,  3133], [3354,  3378], [3585,  3623], [3804,  3858], [4045,  4115], [4277,  4363], [4505,  4605], [4734,  4851]] },
];

/** Every unit: its stack, floor (1 = lowest) and outline in photo px. */
export function units() {
  return STACKS.flatMap((s, si) => {
    const n = s.lines.length - 1, [l, r] = s.x;
    return Array.from({ length: n }, (_, i) => {
      const [tl, tr] = s.lines[i], [bl, br] = s.lines[i + 1];
      return { stack: s, si, floor: n - i, points: [[l, tl], [r, tr], [r, br], [l, bl]] };
    });
  });
}
