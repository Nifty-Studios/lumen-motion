// Run with Node 24 after rig.py. Capture the painted parts and their transforms
// at the real draw boundaries. No test hooks or Blender libraries ship in Lumen.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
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
const read = (p) => readFileSync(source + p, "utf8");
function split(s, needle, call) {
  if (!s.includes(needle)) throw Error(needle);
  return s.replace(needle, needle + "; globalThis.plate(c," + call + ");");
}
let reader = read("reader.ts");
for (const [needle, call] of [
  ["c.fillRect(-162, -19, 179, 50);", '"Far glove",1190,565,280,175'],
  ["cut(c, img, skirt);", '"Skirt",1080,600,490,341'],
  ["cut(c, img, bodice);", '"Bodice",1360,399,200,305'],
  [
    "c.ellipse(1508, 546, 40, 44, 0, 0, Math.PI * 2);\n  c.clip();\n  c.drawImage(img, 0, 0);\n  c.restore();",
    '"Shoulder",1440,470,140,150',
  ],
  ["cut(c, img, head);", '"Head",1320,290,270,220'],
  ["c.translate(1393, 352 - fix * 1.5);", '"Reaction",1350,310,275,200'],
  ["cut(c, img, hat);", '"Hat",1280,210,350,335'],
  ['cut(c, img, new Path2D("M1454 475L1513 453 1521 483 1461 500Z"));', '"Collar",1430,410,120,130'],
  ['cut(c, img, new Path2D("M1431 652L1450 655 1446 677 1428 674Z"));', '"Belt",1380,630,160,80'],
  ["newspaper(c, page, edition, t, img);", '"Far fingers",1170,550,150,180'],
  ["cut(c, img, nearSleeve);", '"Sleeve",1410,440,185,325'],
  ['stroke(c, "M1431 679Q1427 695 1420 708", "#5e382b85", 1.3);', '"Cuff",1330,580,240,195'],
  ["cut(c, img, hand);", '"Hand",1270,575,195,165'],
])
  reader = split(reader.replaceAll("\r", ""), needle, call);
const news = read("newsprint.ts")
  .replace("function print(", "export function print(")
  .replace(/  const n = edition[\s\S]*?  \/\/ Place the painted/, "  // Place the painted");
const entry = String.raw`
import {passenger} from "./reader";
import {ReaderStory} from "./story";
import {print as paper} from "./newsprint";
import {airship,tug,railway} from "./traffic";
const canvas=(w,h)=>{let el=document.createElement('canvas');el.width=w;el.height=h;return el.getContext('2d',{willReadFrequently:true})};
window.onload=()=>{
try{
const img=document.getElementById('reader');
const layers={},files={},poses=[];
const sheet=canvas(275*18,200*20);
const pen=canvas(1672,941);
let f=0,slot=0,active=false;
window.plate=(c,name,x,y,w,h)=>{
 const m=c.getTransform();
 const tag=layers[name]??={x,y,w,h,keys:[]};
 if(!f){
 const tile=canvas(w,h);
 tile.drawImage(c.canvas,-x,-y);
 if(name!=='Reaction')files[name]=tile.canvas.toDataURL();
 tag.basis=m.inverse().translate(x+w/2,y+h/2);
 }
 const pose=m.multiply(tag.basis);
 const row=[f+1,pose.e,pose.f,Math.atan2(pose.b,pose.a),Math.hypot(pose.a,pose.b),Math.hypot(pose.c,pose.d)];
 if(name==='Reaction'){
 if(active){
   if(++slot>=360)throw Error("Expression atlas overflow");
   sheet.drawImage(c.canvas,x,y,w,h,(slot%18)*275,Math.floor(slot/18)*200,w,h)
 }
 row.push(active?slot:0);
 row.splice(1,5,x+w/2,y+h/2,0,1,1);
 }
 if(name==='Reaction'||f%3===0||f===899)tag.keys.push(row);
 c.save();c.resetTransform();c.clearRect(0,0,1672,941);c.restore();
};
const story=new ReaderStory();
for(f=0;f<900;f++){
 const t=f/60;
 if([459,483,510].includes(f))story.touch(t);
 const pose=story.pose(t);
 active=Boolean(pose.blink||pose.glance||pose.smile||pose.cheek||pose.mess);
 passenger(pen,img,t,pose);
 if(f!==0)continue;
 airship(pen,img,t,.2);plate(pen,'Airship',715,158,184,135);
 tug(pen,img,t,.2,.42);plate(pen,'Tug',842,375,305,200);
 railway(pen,img,t+9,.2,.42);plate(pen,'Rail',410,280,1000,160);
}
files.Reaction=sheet.canvas.toDataURL();
for(let i=0;i<4;i++)files['Page'+i]=paper(i,img).toDataURL();
document.body.textContent=JSON.stringify({layers,files});
}catch(e){document.body.textContent=e.stack}
};
`;
const built = await esbuild.build({
  stdin: { contents: entry, resolveDir: resolve(source) },
  bundle: true,
  write: false,
  plugins: [
    {
      name: "isolate-plates",
      setup(b) {
        b.onLoad({ filter: /[\\/]express[\\/](reader|newsprint|traffic)\.ts$/ }, (a) => ({
          loader: "ts",
          contents: a.path.endsWith("reader.ts")
            ? reader
            : a.path.endsWith("newsprint.ts")
              ? news
              : read("traffic.ts") + "\nexport {airship,tug,railway}",
        }));
      },
    },
  ],
});
const html = resolve(out, "paint.html");
writeFileSync(
  html,
  '<body><img id="reader" src="data:image/png;base64,' +
    readFileSync(source + "reader.png").toString("base64") +
    '"><script>' +
    built.outputFiles[0].text +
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
const data = result.split("<body>")[1].split("</body>")[0];
if (!data.startsWith("{")) throw Error(data.slice(0, 500));
const { layers, files } = JSON.parse(data);
for (const [k, v] of Object.entries(files))
  writeFileSync(resolve(out, k + ".png"), Buffer.from(v.split(",")[1], "base64"));
writeFileSync(resolve(out, "keys.json"), JSON.stringify(layers));
console.log(Object.keys(files));
