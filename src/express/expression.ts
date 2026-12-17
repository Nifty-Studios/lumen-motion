import type { Pose } from "./performance";
type Brush = CanvasRenderingContext2D;

// Paint at the same scale as the carriage illustration. At portrait distance
// the lashes and the lip contour should have the same edges as the eyebrow.
let paint: Brush | undefined;
function layer() {
  if (!paint) {
    const canvas = document.createElement("canvas");
    canvas.width = 48;
    canvas.height = 72;
    paint = canvas.getContext("2d")!;
    paint.translate(-1390, -388);
  }
  paint.clearRect(1390, 388, 48, 72);
  return paint;
}

function fill(c: Brush, path: string, color: string | CanvasGradient) {
  c.fillStyle = color;
  c.fill(new Path2D(path));
}

function wash(c: Brush, x: number, y: number, w: number, h: number, ink: string, centre = 0) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const shade = c.createRadialGradient(0, 0, centre, 0, 0, 1);
  shade.addColorStop(0, ink);
  shade.addColorStop(1, ink.slice(0, 7) + "00");
  c.fillStyle = shade;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

function eyelid(c: Brush, { blink, glance, smile }: Pose) {
  // Keep the painted eye for the resting pose. The lid travels over the
  // iris. Its outer corner sits higher because her head is inclined.
  const look = glance * (1 - blink);
  const cheek = smile * 0.75;
  c.save();
  // Cover the resting lash tips as well as the iris. Leave the bridge of
  // the nose and the brow outside the paint.
  wash(c, 1402.8, 409, 4.9, 4, "#b76b49", 0.72);
  wash(c, 1416, 398, 5.7, 4.8, "#a05c3b", 0.63);
  wash(c, 1410, 396.6, 9, 3.8, "#9d5637", 0.57);
  wash(c, 1409.5, 406, 12, 9.6, "#b56a49", 0.69);
  wash(c, 1416, 401, 6.7, 6.7, "#b36946", 0.59);
  wash(c, 1404.5, 402, 4.8, 5.8, "#955035", 0.56);
  wash(c, 1409, 401.5, 11, 8.2, "#883f28a8");
  const crease = blink * 1.7 - look * 1.4;
  const inner = 409.2 + blink * 0.8 - 4.4 * look - cheek;
  const outer = 398.5 + blink * 4.5 + 1.2 * look;
  const h1 = 407.8 + blink * 4.3 - 7.8 * look - cheek;
  const h2 = 402.3 + blink * 7.6 - 4.8 * look - cheek;
  const top = `M1402 ${inner} C1406 ${h1} 1414 ${h2} 1418 ${outer}`;
  const bottom = `M1402 ${inner} C1406 ${412.1 - look * 3.2 - cheek} 1414 ${409.9 - look * 4.8 - cheek} 1418 ${outer}`;
  wash(c, 1409.5, 408 + blink * 2 - look * 3, 9.5, 5.5, "#662e1db0");
  const lid = c.createLinearGradient(1408, 395 + crease, 1410, 410 + crease);
  lid.addColorStop(0, "#894329");
  lid.addColorStop(0.34, "#b66b47");
  lid.addColorStop(0.68, "#ad5e3d");
  lid.addColorStop(1, "#7b3a22");
  fill(c, top + ` Q1418 ${391 + crease} 1404 ${396 + crease} Q1400 ${398 + crease} 1402 ${inner}`, lid);
  wash(c, 1408, 399 + crease, 7.7, 3.6, "#d78b5c5f");
  // As the lid unfolds, the crease shortens and fades from the inside.
  const fold = inner - 1 - 7 * blink;
  fill(
    c,
    `M1403 ${fold} Q1397 ${389 + crease + blink * 3} 1417 ${396 + crease} Q1400 ${391.4 + crease + blink * 2.7} 1403 ${fold}`,
    `rgba(84,38,25,${0.56 - 0.27 * blink})`,
  );
  if (blink < 1) {
    c.save();
    const opening = new Path2D(
      top + ` C1414 ${409.9 - look * 4.8 - cheek} 1406 ${412.1 - look * 3.2 - cheek} 1402 ${inner}`,
    );
    c.clip(opening);
    c.fillStyle = "#bd8761";
    c.fillRect(1401, 395, 19, 20);
    const x = 1409.6 - 2.1 * glance,
      y = 407.4 - 4.6 * glance;
    c.fillStyle = "#2d150e";
    c.beginPath();
    c.ellipse(x, y, 4.35, 5.4, 0, 0, Math.PI * 2);
    c.fill();
    wash(c, x + 1.4, y + 1.8, 3.1, 2.8, "#975328");
    wash(c, x - 0.6, y - 0.4, 3.1, 4, "#0e0807", 0.65);
    wash(c, x - 1.2, y - 0.1, 0.96, 0.96, "#f3c592", 0.38);
    c.restore();
    c.strokeStyle = "#61301db3";
    c.lineWidth = 0.58;
    c.stroke(new Path2D(bottom));
  }
  // The foreshortened lash line gathers at the outer third of the lid.
  const lashes = `M1399.4 ${inner + 0.25} Q1401 ${inner - 0.1} 1402 ${inner - 0.7} C1406 ${h1 - 1.15} 1414 ${h2 - 1.65} 1419.8 ${outer - 2} C1416 ${h2 + 0.72} 1406 ${h1 + 2.7} 1399.4 ${inner + 0.25}`;
  fill(c, lashes, "#1b0d0a");
  for (const u of [0.36, 0.55, 0.71, 0.81]) {
    const v = 1 - u;
    const x = 1402 * v ** 3 + 3 * 1406 * u * v * v + 3 * 1414 * u * u * v + 1418 * u ** 3;
    const y = inner * v ** 3 + 3 * h1 * u * v * v + 3 * h2 * u * u * v + outer * u ** 3;
    const tip = 3.5 - 1.75 * look - 0.3 * blink;
    fill(c, `M${x - 0.7} ${y - 0.4} q0.2 1.9 -2.65 ${tip} q2.95 -0.3 3.65 ${-tip - 0.5}`, "#22110de6");
  }
  c.restore();
}

// Leave the silhouette at the front of the mouth attached to the profile.
// The lower lip rounds into the smile as the corner lifts.
function lips(c: Brush, s: number) {
  const x = 1415.4 + 3.4 * s,
    y = 441.3 - 4.15 * s;
  const seam = `M1401 441.25 C1403 ${443.7 - 0.5 * s} 1408 ${443.7 - 0.8 * s} ${x} ${y}`;
  c.save();

  fill(c, "M1402 437.7 L1417 438 L1418 446 L1414 451.8 L1407 449.7 L1406 443.2 L1401.5 442Z", "#b96e48");
  wash(c, 1415, 442, 8.5, 7.8, "#ba704a", 0.6);
  wash(c, 1413, 448.5, 6.7, 3.9, "#8c482ead");
  wash(c, x + 0.2, y + 0.1, 3.6, 2.8, "#8b4024b5");
  const lower = c.createLinearGradient(1410, 442 - s * 2, 1412, 450);
  lower.addColorStop(0, "#692015");
  lower.addColorStop(0.44, "#ae482c");
  lower.addColorStop(1, "#77301e");
  fill(c, seam + ` Q${1411 + 4 * s} ${451 - 2.2 * s} 1407 ${449.55 - 0.67 * s} Q1403.7 448.2 1406.3 443.4Z`, lower);
  wash(c, 1409.4, 445.9 - s * 0.8, 2.9, 1.45, "#f69969a0");
  const upper = c.createLinearGradient(1402, 438, 1403, 443.5);
  upper.addColorStop(0, "#8a3620");
  upper.addColorStop(1, "#57110b");
  fill(c, seam + ` C${1411 + 2 * s} ${441.9 - 1.5 * s} 1405 436.8 1402 439 Q1400.7 440 1401 441.25`, upper);
  wash(c, 1404, 440, 3, 1.4, "#d26c4770");
  fill(c, seam + ` C1409 ${445.3 - 1.3 * s} 1403 ${445 - 0.6 * s} 1401 441.25`, "#330e0a");
  fill(c, "M1406.4 443.6 Q1402.8 450 1413 450.8 Q1401 451.6 1406.4 443.6", "#3f1710");
  wash(c, x - 0.4, y + 0.4, 1.5, 1.4, "#4c190fcc");
  c.restore();
}

export function expression(c: Brush, pose: Pose) {
  const { glance, blink, smile } = pose;
  if (!glance && !blink && !smile) return;
  c.save();
  if (smile) {
    const brush = layer();
    brush.globalAlpha = smile;
    wash(brush, 1420, 417, 14, 10, "#d35d484a");
    wash(brush, 1420, 411, 8, 4, "#f4ab7055");
    brush.globalAlpha = 1;
    c.drawImage(brush.canvas, 1390, 388);
  }
  if (blink || glance) {
    const brush = layer();
    eyelid(brush, pose);
    c.globalAlpha = Math.min(1, Math.max(blink, glance) * 3.5);
    c.drawImage(brush.canvas, 1390, 388);
  }
  if (smile) {
    const brush = layer();
    lips(brush, smile);
    c.globalAlpha = Math.min(1, smile * 3);
    c.drawImage(brush.canvas, 1390, 388);
  }
  c.restore();
}
