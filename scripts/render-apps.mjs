// Renders the animations and copies them into the apps:
//   desktop/public/motion/{welcome,loading}.mp4, mobile/assets/motion/{welcome-portrait,loading}.mp4
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync } from "node:fs";

const renders = [
  ["Welcome", "out/welcome.mp4", ["--crf", "24"]],
  ["WelcomePortrait", "out/welcome-portrait.mp4", ["--crf", "24"]],
  ["Loading", "out/loading.mp4", ["--crf", "22"]],
];
for (const [id, out, extra] of renders)
  execFileSync("npx", ["remotion", "render", id, out, "--codec", "h264", ...extra], { stdio: "inherit", shell: process.platform === "win32" });

const copy = (from, to) => {
  mkdirSync(to.slice(0, to.lastIndexOf("/")), { recursive: true });
  copyFileSync(from, to);
  console.log(`${from} -> ${to}`);
};
copy("out/welcome.mp4", "../desktop/public/motion/welcome.mp4");
copy("out/loading.mp4", "../desktop/public/motion/loading.mp4");
copy("out/welcome-portrait.mp4", "../mobile/assets/motion/welcome-portrait.mp4");
copy("out/loading.mp4", "../mobile/assets/motion/loading.mp4");
