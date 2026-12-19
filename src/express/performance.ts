import { interpolate, spring } from "remotion";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
// Ease through the in-betweens with a short anticipation and a long release.
export function ramp(frame: number, start: number, end: number) {
  const u = interpolate(frame, [start, end], [0, 1], clamp);
  return interpolate(
    u,
    [0, 0.08, 0.22, 0.4, 0.6, 0.78, 0.92, 1],
    [0, 0.014, 0.098, 0.34, 0.66, 0.902, 0.986, 1],
    clamp,
  );
}

export function poseAt(f: number) {
  const move = (start: number, end: number) => ramp(f, start, end);
  const hold = (a: number, b: number, c: number, d: number) => move(a, b) - move(c, d);
  const blink = hold(217, 224, 228, 241) + hold(577, 586, 595, 610) + hold(852, 859, 863, 876);
  const page = move(305, 451);
  const hat = hold(680, 708, 733, 770);
  const tilt =
    move(492, 511) *
    (1 -
      spring({
        frame: Math.max(0, f - 703),
        fps: 60,
        config: { stiffness: 145, damping: 15, mass: 0.78 },
        durationInFrames: 44,
      }));
  // Each tap frees another group of pins. Curls at the nape settle last.
  const loose = (lag: number) =>
    0.29 * move(460 + lag, 474 + lag) + 0.31 * move(476 + lag, 489 + lag) + 0.4 * move(491 + lag, 505 + lag);
  const comb = move(614, 678);
  return {
    blink,
    glance: hold(526, 541, 570, 585),
    upperLip: hold(536, 559, 589, 626),
    lowerLip: hold(541, 566, 583, 613),
    cheek: hold(538, 565, 599, 635),
    squint: hold(543, 572, 596, 620),
    dimple: hold(544, 563, 590, 620),
    smile: hold(535, 558, 594, 623),
    lap: hold(510, 543, 784, 851),
    reach: hold(571, 616, 747, 797),
    hat,
    tilt,
    mess: loose(0) * (1 - comb),
    curl: (index: number) => {
      const lag = (index * 7) % 11;
      return loose(lag) * (1 - ramp(f, 609 + lag, 665 + lag * 1.8));
    },
    page: page === 1 ? 0 : page,
    edition: page === 1 ? 1 : 0,
    breath:
      hold(-86, 30, 32, 154) +
      hold(154, 220, 227, 320) +
      hold(320, 429, 435, 522) +
      hold(522, 596, 602, 699) +
      hold(699, 798, 813, 930),
    read: move(155, 207) - move(212, 236) + move(236, 281) - move(290, 334),
    paperSettle:
      spring({ frame: Math.max(0, f - 436), fps: 60, config: { damping: 10, stiffness: 190 }, durationInFrames: 45 }) -
      move(436, 452),
  };
}
export type Pose = ReturnType<typeof poseAt>;

// Keep the right wall in frame. Follow the turning sheet down, then
// move back up with the hand. Both planes use the same lens.
export function framing(f: number) {
  const opening = ramp(f, 0, 145);
  const paper = ramp(f, 285, 363) - ramp(f, 500, 593);
  const portrait = ramp(f, 500, 593) - ramp(f, 734, 856);
  const wide = ramp(f, 780, 896);
  const width = 1450 - 335 * opening - 174 * paper - 517 * portrait + 167 * wide;
  const right = 1650 + 4 * opening - 26 * paper - 28 * portrait;
  const top = 56 + 81 * opening + 112 * paper + 88 * portrait - 44 * wide;
  // Give the brim some headroom while the curl comes loose.
  const follow = ramp(f, 403, 476) - ramp(f, 500, 593);
  return { left: right - width - 60 * follow, top: top - 25 * follow, zoom: 1280 / (width + 60 * follow) };
}
