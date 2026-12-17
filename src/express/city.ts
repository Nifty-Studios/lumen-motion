import { rng, traffic } from "./traffic";
type Pen = CanvasRenderingContext2D;
const rand = rng(1893);
const drops = Array.from({ length: 420 }, () => ({ x: rand(), y: rand(), speed: rand() + 0.6 }));
export const pane = new Path2D();
pane.roundRect(427, 135, 990, 437, 62);

function river(c: Pen, t: number, night: number) {
  for (let i = 0; i < 220; i++) {
    const p = drops[i]!;
    const x = 866 + 492 * p.x;
    const shore = 455 + Math.max(0, x - 1016) * 0.17;
    const y = shore + (571 - shore) * p.y;
    if (x < 965 && y > 508 + (x - 866) * 0.55) continue;
    const phase = t * (1 + p.speed) + i * 29;
    const glint = 0.5 + 0.5 * Math.sin(phase);
    c.fillStyle = `rgba(208,222,235,${(0.35 - night * 0.2) * glint})`;
    c.fillRect(x + 3 * Math.sin(phase * 0.7), y, 2 + p.y * 7, 0.8);
  }
  for (const x of [880, 892, 942, 1055, 1080, 1092, 1132, 1140, 1171, 1204, 1255, 1312, 1354]) {
    const shore = 458 + Math.max(0, x - 1016) * 0.17;
    for (let i = 0; i < 15; i++) {
      const a = t * 2.7 + x + i * 5;
      const length = (0.6 + 0.4 * Math.cos(a)) * (3 + i * 0.45);
      c.fillStyle = `rgba(255,190,108,${(0.28 + night * 0.3) * (1 - i / 17)})`;
      c.fillRect(x - length / 2 + Math.sin(a * 0.67) * 3, shore + i * 6, length, 1.4);
    }
  }
}

// The city has extra room on the edges so the opening camera move
// never pulls the source frame into view through the window.
export function outside(c: Pen, cabin: HTMLImageElement, reader: HTMLImageElement, t: number) {
  c.save();
  c.translate(922, 354);
  c.scale(1.16, 1.16);
  c.translate(-922, -354);
  c.drawImage(cabin, 0, 0);
  const sky = c.createLinearGradient(0, 135, 0, 561);
  sky.addColorStop(0, "#26203a67");
  sky.addColorStop(0.46, "#b868354a");
  sky.addColorStop(1, "#34243e47");
  c.fillStyle = sky;
  c.fillRect(420, 130, 1000, 450);
  river(c, t, 0.24);
  traffic(c, reader, t);
  c.lineWidth = 0.8;
  c.strokeStyle = "#eee6db52";
  c.beginPath();
  for (const { x, y, speed } of drops) {
    const u = (y + t * speed * 0.84) % 1;
    const a = 420 + ((x + 1 - 0.07 * u) % 1) * 1000;
    const b = 124 + u * 470;
    c.moveTo(a, b);
    c.lineTo(a - 2 * speed, b + 12 * speed);
  }
  c.stroke();
  c.restore();
}

export function glass(c: Pen, t: number) {
  c.save();
  c.clip(pane);
  c.clearRect(412, 128, 1024, 460);
  c.fillStyle = "#42281e14";
  c.fillRect(412, 128, 1024, 460);
  rainGlass(c, t, 316);
  c.restore();
}

function rainGlass(c: Pen, t: number, count: number) {
  // Surface tension holds the little beads still. Heavier drops accelerate
  // intermittently and leave a thin track that catches the light.
  for (let i = 0; i < count; i++) {
    const d = drops[i]!;
    const sliding = i % 5 === 0;
    const r = sliding ? d.speed * 1.32 : d.speed * 0.68;
    const clock = t * d.speed * 0.027 + d.y;
    const u = sliding ? (clock - 0.038 * Math.sin(clock * Math.PI * 8)) % 1 : d.y;
    const x = 427 + d.x * 991 + (sliding ? Math.sin(21 * u + i) * 1.6 : 0);
    const y = 128 + u * 452;
    if (sliding) {
      c.lineWidth = r * 0.85;
      c.strokeStyle = "#c6dbfe3f";
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 1, y - 8, x - 1, y - 22 * d.speed);
      c.stroke();
    }
    c.fillStyle = "#121b3270";
    c.beginPath();
    c.ellipse(x, y, r, r * (sliding ? 1.85 : 1.23), 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#f6f4eacc";
    c.beginPath();
    c.ellipse(x - r * 0.3, y - r * 0.58, r * 0.52, r * 0.65, 0, 0, Math.PI * 2);
    c.fill();
  }
}
