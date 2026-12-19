// Generate an offline preview of the actual interactive stage.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

import { createRequire } from "node:module";

import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("../../shared/", import.meta.url)));
const modules = "node_modules/.pnpm";
const version = readdirSync(modules)
  .filter((n) => /^esbuild@\d+\.\d+\.\d+$/.test(n))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  .pop();
const esbuild = createRequire(import.meta.url)(resolve(modules, version, "node_modules/esbuild"));
const out = resolve("../motion/out/blender");
mkdirSync(out, { recursive: true });
const source = "src/scenes/express/";

const asset = (name) => "data:image/png;base64," + readFileSync(source + name + ".png").toString("base64");
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
const code = await esbuild.build({
  bundle: true,
  write: false,
  stdin: {
    resolveDir: resolve(source),
    contents: `
import {passenger} from "./reader";
import {ReaderStory} from "./story";
window.onload=()=>{
 const story=new ReaderStory();
 const panel=document.createElement("canvas");
 panel.width=1200;panel.height=780;
 const c=panel.getContext("2d");
 c.fillStyle="#221b16";c.fillRect(0,0,1200,780);
 const scene=document.createElement("canvas");
 scene.width=600;scene.height=520;
 const ctx=scene.getContext("2d");
 ctx.setTransform(4,0,0,4,-1350*4,-362*4);
 for(const f of [459,483,510])story.touch(f/60);
 [530,561,575,583,590,596,607,625,645].forEach((f,i)=>{
 const x=i%3*400,y=Math.floor(i/3)*260;
 ctx.drawImage(document.querySelector("#cabin"),0,0);
 passenger(ctx,document.querySelector("#reader"),f/60,story.pose(f/60));
 c.drawImage(scene,55,111,400,258,x,y,398,258);
 c.font="16px Georgia";c.fillStyle="#efd0a0";c.fillText(String(f),x+12,y+243);
 });
 document.body.textContent=panel.toDataURL();
};
`,
  },
});
const html = resolve(out, "expressions.html");
writeFileSync(
  html,
  '<body><img id="reader" src="' +
    asset("reader") +
    '"><img id="cabin" src="' +
    asset("cabin") +
    '"><script>' +
    code.outputFiles[0].text +
    "</script></body>",
);
const result = execFileSync(
  process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
  [
    "--headless",
    "--no-first-run",
    "--disable-background-networking",
    "--user-data-dir=" + resolve(out, "preview-profile"),
    "--dump-dom",
    pathToFileURL(html).href,
  ],
  { encoding: "utf8", maxBuffer: 32e6, stdio: ["ignore", "pipe", "ignore"], timeout: 90000 },
);
const data = result.split("<body>data:image/png;base64,")[1].split("</body>")[0];
writeFileSync(resolve(out, "expressions.png"), Buffer.from(data, "base64"));
