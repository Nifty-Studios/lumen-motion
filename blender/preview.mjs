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
const code = await esbuild.build({
  bundle: true,
  write: false,
  minify: true,
  stdin: {
    resolveDir: resolve(source),
    contents: `
import {board} from "./stage";
const get=id=>document.getElementById(id);
const canvas=get('stage');
const opts={motion:"full",look:{daylight:.82,wind:.3,clouds:.4,rain:true},cadence:()=>1000/Number(get("fps").value),paused:()=>false};
let frames=[], durations=[], time=0, taps=0;
const raf=window.requestAnimationFrame.bind(window);
const ctx=canvas.getContext("2d",{alpha:false});
const testing=location.search==='?measure';
if(testing){
let painted=false;
const blit=ctx.drawImage.bind(ctx);
ctx.drawImage=(...args)=>{painted=true;blit(...args)};
window.requestAnimationFrame=cb=>raf(now=>{
  painted=false;
  let start=performance.now();
  cb(now);
  const duration=performance.now()-start;
  if(painted){
    if (frames.length < 6000){frames.push(now);durations.push(duration)}
  }
});
}
let ride;
const begin=()=>{
  ride?.leave();
  ride=board(canvas,get('cabin').src,get('reader').src,opts);
  time=performance.now();taps=0;
  frames=[];durations=[];
};
get('again').onclick=begin;
get('hair').onclick=()=>{taps=3;ride.touch()};
get('weather').onchange=e=>{
  const w=e.target.value;
  opts.look={daylight:w==='Night' ? .05 : .82,wind:.3,rain:w==='Rain',snow:w==='Snow',storm:false,clouds:.4};
  ride.update(opts)
};
get('fps').onchange=begin;
get('hold').onclick=()=>{opts.motion=opts.motion==='full'?'still':'full';get('hold').textContent=opts.motion==='full'?'Pause':'Play';taps=3;ride.update(opts)};
begin();
function tick(now){
 const elapsed=now-time;
 if(taps<3 && elapsed>7400+taps*370){ride.touch();taps++}
 if(testing && elapsed>=16000){
   const diffs=frames.slice(1).map((v,i)=>v-frames[i]).sort((a,b)=>a-b);
   durations.sort((a,b)=>a-b);
   const p95=arr=>arr[Math.floor(arr.length*.95)];
   const report={count:frames.length,rate:1000*(frames.length-1)/(frames.at(-1)-frames[0]),gap95:p95(diffs),cpu95:p95(durations),long:diffs.filter(d=>d>50.5).length};
   fetch('/metrics',{method:'POST',body:JSON.stringify(report)});return;
 }
 raf(tick);
}
raf(tick);
`,
  },
});
writeFileSync(
  resolve(out, "Live.html"),
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Steam Express · Live</title>
<style>body{background:#17120f;color:#f2e6d4;font:15px system-ui;margin:0 auto;max-width:1262px;padding:1.4vh 2vw}header{display:flex;align-items:center;gap:10px;flex-wrap:wrap}h1{font:30px Georgia;margin:6px auto 6px 0}select,button{font:inherit;color:inherit;border:1px solid #745739;border-radius:5px;background:#271e18;padding:8px 12px}main{position:relative;width:min(100%,102vh);margin:14px auto}canvas{width:100%;display:block}#hair{position:absolute;left:77%;top:32%;width:18%;height:19%;background:none;border:none;cursor:pointer}p{text-align:center;color:#dcb782}</style>
<header><h1>Steam Express</h1><select aria-label="Weather" id="weather"><option>Rain</option><option>Clear</option><option>Night</option><option>Snow</option></select><select aria-label="Frame target" id="fps"><option value="30">30 fps</option><option value="15">15 fps</option><option value="60">60 fps</option></select><button id="hold">Pause</button><button id="again">Replay</button></header>
<main><canvas id="stage"></canvas><button id="hair" aria-label="Touch her hair"></button></main>
<p>Watch the page turn and the hair adjustment, or tap her hair once or three times.</p>
<img hidden id="reader" src="${asset("reader")}"><img hidden id="cabin" src="${asset("cabin")}"><script>${code.outputFiles[0].text}</script></html>`,
);
