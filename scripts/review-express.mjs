import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { shots } from "../src/express/shots.ts";
import { framing, poseAt } from "../src/express/performance.ts";

let cursor = 0;
const labels = ["Start", "Middle", "End"];
const review = shots.map(({ from, name, durationInFrames }, i) => {
  assert.equal(from, cursor, name);
  cursor += durationInFrames;
  const number = String(i + 1).padStart(2, "0");
  const stills = [from, from + Math.floor(durationInFrames / 2), cursor - 1].map((frame, k) => {
    const n = String(frame).padStart(3, "0");
    const label = labels[k];
    return { frame, source: `element-${n}.png`, file: `${number}-${n}-${label.toLowerCase()}.png`, label };
  });
  return { number, name, stills };
});
assert.equal(cursor, 900);
assert.equal(review.length, 9);
assert.ok(shots[0].durationInFrames >= 120);
for (let f = 0; f < cursor; f++) {
  const { left, top, zoom } = framing(f);
  const pose = poseAt(f);
  assert.ok(
    zoom > 0 && left - 40 / zoom >= 0 && top >= 0 && left + 1280 / zoom <= 1671 && top + 720 / zoom <= 941,
    "Camera at " + f,
  );
  for (const value of Object.values(pose))
    if (typeof value === "number") assert.ok(Number.isFinite(value), "Pose at " + f);
  for (let k = 0; k < 16; k++) assert.ok(pose.curl(k) >= 0 && pose.curl(k) <= 1, "Curl at " + f);
}
assert.ok(poseAt(380).page > 0 && poseAt(380).page < 1);
assert.equal(poseAt(459).edition, 1);
assert.equal(poseAt(575).cover, 1);
assert.ok(poseAt(583).shake > 0 && poseAt(596).shake < 0);
for (let f = 510; f < 850; f++) {
  const pose = poseAt(f);
  assert.equal(pose.blink, 0);
  if (pose.shake) assert.equal(pose.cover, 1);
}
assert.equal(poseAt(683).mess, 0);
assert.equal(poseAt(717).hat, 1);
assert.equal(poseAt(899).lap, 0);
const stills = review.flatMap((shot) => shot.stills);
const input = process.argv[2];
if (input === "--frames") {
  console.log(stills.map(({ frame }) => frame).join(","));
} else {
  const folder = input === "out/blender/proof" ? "out/blender/gallery" : "out/steam-express";
  const seen = new Set();
  const images = stills.map(({ source }) => {
    const data = readFileSync(join(input ?? "out/express-frames", source));
    assert.equal(data.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", source);
    assert.equal(data.readUInt32BE(16), 1280, source);
    assert.equal(data.readUInt32BE(20), 720, source);
    const digest = createHash("sha256").update(data).digest("hex");
    assert.ok(!seen.has(digest), "Duplicate frame " + source);
    seen.add(digest);
    return data;
  });
  mkdirSync(folder, { recursive: true });
  stills.forEach(({ file }, i) => writeFileSync(join(folder, file), images[i]));
  const html = readFileSync(new URL("review-express.html", import.meta.url), "utf8");
  writeFileSync(join(folder, "index.html"), html.replace(/\/\* shots \*\/\s*\[\]/, JSON.stringify(review)));
  console.log(
    "Checked 900 frames of camera and pose data. Wrote " + seen.size + " unique PNGs and " + folder + "/index.html",
  );
}
