import { interpolate } from "remotion";
// Fixed once per illustration, independent of the order in which frames render.
export function rng(initial: number) {
  let seed = initial;
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

type Pen = CanvasRenderingContext2D;

// These silhouettes are traced in the full 1672 x 941 passenger painting.
// Keep the engravings, rivets and window light at the same scale as the city.
const envelope = new Path2D(
  "M742 257 Q762 235 808 234 C834 233 860 238 863 251 Q860 268 824 271 L787 273 Q755 271 742 257Z M787 272 L825 270 823 285 789 287Z",
);
const tail = new Path2D("M764 247L740 239 743 251 751 256 740 269 749 269 765 263 755 256Z");
const cables = new Path2D(
  "M757 262L788 283 774 269 M769 267L793 282 M822 282L849 262 M824 278L837 267 M741 256L758 255 M801 235V228",
);
const engine = new Path2D(
  "M590 412V385L612 384 614 380 639 380 643 385 647 384 647 379 651 379 651 384 659 384 659 380 663 380 663 385 670 385 670 371 678 371 678 385 Q690 386 690 397L696 396 698 402 702 407 702 414 590 414Z",
);
const coach = new Path2D("M517 412L518 384 Q520 380 524 380 L582 381 Q590 381 590 389 L590 413Z");
const hull = new Path2D(
  "M930 507L947 509 951 505 952 491 955 491 955 501 965 502 967 468 976 468 979 501 989 501 991 496 994 500 1000 500 1004 508 1004 516 1024 517 1022 530 Q979 530 933 516Z",
);

// Cache soft, irregular tufts. Successive exhaust beats expand and lose
// definition as they drift. All sources share the same crosswind.
const tufts = new Map<string, HTMLCanvasElement>();
function tuft(color: string) {
  const cached = tufts.get(color);
  if (cached) return cached;
  const tile = document.createElement("canvas");
  tile.width = tile.height = 64;
  const ink = tile.getContext("2d")!;
  const random = rng(83);
  for (let i = 0; i < 28; i++) {
    const a = random() * Math.PI * 2,
      r = random() * 18;
    const x = 32 + Math.sin(a) * r,
      y = 32 + Math.cos(a) * r;
    const shade = ink.createRadialGradient(x, y, 1, x, y, 8 + random() * 7);
    shade.addColorStop(0, color + "a0");
    shade.addColorStop(1, color + "00");
    ink.fillStyle = shade;
    ink.fillRect(0, 0, 64, 64);
  }
  tufts.set(color, tile);
  return tile;
}

export function steam(
  c: Pen,
  x: number,
  y: number,
  t: number,
  drift: number,
  size: number,
  color = "#efe1cd",
  opacity = 0.22,
) {
  const puff = tuft(color);
  c.save();
  const alpha = c.globalAlpha;
  for (let i = 0; i < 24; i++) {
    const u = (t * 0.29 + i / 24) % 1;
    const r = size * (0.35 + 1.65 * u);
    const px = x + drift * u + Math.sin(i * 7.4 + u * 9) * r * 0.24;
    const py = y - size * (1 - Math.exp(-u * 3)) * 3.3 + r * Math.sin(i * 3.3 + u * 2) * 0.25;
    c.globalAlpha = alpha * opacity * (1 - u) ** 1.35;
    c.drawImage(puff, px - r, py - r, r * 2, r * 2);
  }
  c.restore();
}

function paint(c: Pen, img: HTMLImageElement, shape: Path2D, night: number) {
  c.save();
  c.clip(shape);
  c.drawImage(img, 500, 230, 530, 305, 500, 230, 530, 305);
  c.fillStyle = `rgba(8,15,35,${night * 0.42})`;
  c.fillRect(500, 230, 530, 305);
  c.restore();
}

function airship(c: Pen, img: HTMLImageElement, t: number, night: number) {
  const x = interpolate(t, [0, 15], [737, 1030]);
  if (x > 1500 || x < 350) return;
  c.save();
  c.translate(x, 218 + 7 * Math.sin(t * 0.095) + 2 * Math.sin(t * 0.38));
  c.rotate(-0.013 + 0.012 * Math.sin(t * 0.35));
  c.translate(-801, -255);
  c.fillStyle = night > 0.5 ? "#262636" : "#474758";
  c.fill(tail);
  c.lineWidth = 0.85;
  c.strokeStyle = "#343342";
  c.stroke(tail);
  c.stroke(cables);
  paint(c, img, envelope, night);
  c.strokeStyle = "#332f3a99";
  c.stroke(envelope);
  // Belt, brass seams and the turning screw on the rear engine.
  c.strokeStyle = "#d7a164b3";
  c.stroke(new Path2D("M745 256Q815 246 862 250 M742 241L758 250 M742 268L757 261 M790 285L821 283"));
  c.fillStyle = "#262431";
  c.fillRect(737, 254, 11, 3);
  c.beginPath();
  c.ellipse(738, 255, 1, 1 + 9 * Math.abs(Math.cos(t * 15)), 0, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

// The tracks run behind the warehouses and station on the opposite bank.
const track = new Path2D(
  "M422 270H1177V390L1151 392V401L1118 400 1108 406 1089 402 1070 412 1039 410 1030 413 817 415 422 419Z",
);
function railway(c: Pen, img: HTMLImageElement, t: number, night: number, wind: number) {
  const x = interpolate(t, [12.9, 15], [409, 816]);
  if (x < 401) return;
  c.save();
  c.save();
  c.clip(track);
  c.translate(x, 419 - (x - 425) * 0.006);
  c.rotate(-0.006);
  c.translate(-702, -415);
  for (let i = 0; i < 6; i++) {
    c.save();
    c.translate(-73 * i, 0);
    paint(c, img, coach, night);
    c.fillStyle = "#1a1c26";
    c.fillRect(517, 411, 74, 3);
    c.fillRect(524, 413, 11, 4);
    c.fillRect(572, 413, 11, 4);

    c.restore();
  }
  paint(c, img, engine, night);
  const a = x / 5;
  for (const cx of [652, 665, 684]) {
    c.beginPath();
    c.arc(cx, 410, 5, 0, Math.PI * 2);
    c.fillStyle = "#24212b";
    c.fill();
    c.strokeStyle = "#a67c59";
    c.lineWidth = 1;
    c.stroke();
    c.beginPath();
    c.moveTo(cx, 410);
    c.lineTo(cx + Math.cos(a) * 5, 410 + Math.sin(a) * 5);
    c.stroke();
  }
  c.fillStyle = "#bc8b64";
  c.fillRect(649 + Math.cos(a) * 3, 409 + Math.sin(a) * 3, 37, 1.5);

  c.fillStyle = "#ffedbe";
  c.fillRect(690, 398, 5, 4);
  c.restore();
  c.globalAlpha = Math.max(0, Math.min(1, (1280 - x) / 95));
  if (c.globalAlpha > 0)
    steam(c, x - 28, 375 - (x - 425) * 0.006, t, -125 - wind * 55, 17, night > 0.5 ? "#85889b" : "#f5eae2", 0.57);
  c.restore();
}

function tug(c: Pen, img: HTMLImageElement, t: number, night: number, wind: number) {
  // Approach from beneath the centre arch. Distance falls linearly, so
  // both apparent speed and size increase as she nears the carriage.
  const u = interpolate(t, [0, 15], [0.57, 0.78]);
  const size = 0.23 / (1 - 0.927 * u);
  const x = 903 + (size - 0.23) * 300;

  c.save();
  c.globalAlpha = Math.min(1, u * 14, (1 - u) * 20);
  c.translate(x, 451 + (size - 0.23) * 113 + size * Math.sin(t * 2));
  c.scale(size, size);
  // Broken reflection below the hull, then the two spreading wakes.
  for (let i = 0; i < 12; i++) {
    const ripple = Math.sin(t * 3.1 + i * 4);
    c.fillStyle = `rgba(31,34,49,${(12 - i) * 0.035})`;
    c.fillRect(-39 + 5 * ripple, -6 + i * 2, 78 - i * 3, 1.7);
    c.fillStyle = "#ffce8388";
    c.fillRect(17 + 4 * ripple, 5 + i * 2, 3 + 3 * ripple, 1.2);
  }
  for (let i = 0; i < 40; i++) {
    const p = (i / 40 + t * 0.27) % 1;
    c.fillStyle = `rgba(239,232,220,${(1 - p) * 0.74})`;
    c.fillRect(46 - p * 190, 6 - p * 16 + 3 * Math.sin(i * 9 + p * 4), 3 + (i % 6), 1.4);
    c.fillRect(-30 - p * 125, -9 - p * 53 + 3 * Math.sin(i * 3), 3 + (i % 8), 1.5);
  }
  c.rotate(Math.sin(t * 1.3) * 0.015);
  c.translate(-977, -524);
  paint(c, img, hull, night);

  steam(c, 972, 469, t, -59 - 48 * wind, 11, night > 0.5 ? "#888ca2" : "#eee8df", 0.52);
  c.restore();
}

export function traffic(c: Pen, img: HTMLImageElement, t: number) {
  const night: number = 0.21,
    wind = 0.42;
  const smoke = night > 0.5 ? "#565874" : "#646678";
  steam(c, 1295, 259, t, -55 - wind * 80, 19, smoke, 0.43);
  steam(c, 1331, 333, t + 2, -45 - wind * 60, 12, smoke, 0.44);
  steam(c, 726, 287, t + 1, -40 - wind * 55, 13, smoke, 0.46);
  airship(c, img, t, night);
  railway(c, img, t, night, wind);
  tug(c, img, t, night, wind);
}
