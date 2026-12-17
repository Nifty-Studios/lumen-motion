import { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Backdrop } from "../components/remocn/backdrop";
import { ParallaxDepth } from "../components/remocn/parallax-depth";
import { outside, glass } from "./city";
import { passenger } from "./reader";
import { steam } from "./traffic";
import { shots } from "./shots";
import { framing, poseAt } from "./performance";

// Extend the left edge past the 33.28 px opening move on both layers.
const bleed = 40;
function Shot({ start }: { start: number }) {
  const frame = start + useCurrentFrame();
  const cabin = useRef<HTMLImageElement>(null);
  const reader = useRef<HTMLImageElement>(null);
  const near = useRef<HTMLCanvasElement>(null);
  const far = useRef<HTMLCanvasElement>(null);
  // Remotion Img holds rendering until both paintings are decoded. Draw
  // directly from the requested frame, even on an out-of-order seek.
  useLayoutEffect(() => {
    const bg = cabin.current!,
      art = reader.current!;
    const foreground = near.current!.getContext("2d")!;
    const exterior = far.current!.getContext("2d")!;
    const draw = () => {
      if (!bg.naturalWidth || !art.naturalWidth || !bg.complete || !art.complete) return;
      const { zoom, left, top } = framing(frame);
      const t = frame / 60;
      for (const c of [foreground, exterior]) {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, 1280 + bleed, 720);
        c.setTransform(zoom, 0, 0, zoom, bleed - left * zoom, -top * zoom);
        c.imageSmoothingQuality = "high";
      }
      outside(exterior, bg, art, t);
      foreground.drawImage(bg, 0, 0);
      glass(foreground, t);
      steam(foreground, 628, 716, t, 10, 16);
      passenger(foreground, art, t, poseAt(frame));
    };
    bg.addEventListener("load", draw);
    art.addEventListener("load", draw);
    draw();
    return () => {
      bg.removeEventListener("load", draw);
      art.removeEventListener("load", draw);
    };
  }, [frame]);
  const windowLayer = (
    <canvas ref={far} width={1280 + bleed} height={720} style={{ position: "absolute", left: -bleed }} />
  );
  const carriage = (
    <canvas ref={near} width={1280 + bleed} height={720} style={{ position: "absolute", left: -bleed }} />
  );
  return (
    <AbsoluteFill>
      <Img ref={cabin} src={staticFile("express/cabin.png")} style={{ display: "none" }} />
      <Img ref={reader} src={staticFile("express/reader.png")} style={{ display: "none" }} />
      {start === 0 ? (
        <ParallaxDepth
          layers={[
            { content: windowLayer, depth: 4 },
            { content: carriage, depth: 1 },
          ]}
          distance={0.026}
          push={0}
          skyColor="#261815"
        />
      ) : (
        <>
          <AbsoluteFill>{windowLayer}</AbsoluteFill>
          <AbsoluteFill>{carriage}</AbsoluteFill>
        </>
      )}
    </AbsoluteFill>
  );
}

export function SteamExpress() {
  return (
    <Sequence name="Steam Express" durationInFrames={900}>
      <Backdrop fill={{ type: "color", value: "#261815" }} padding={0} radius={0} shadow="">
        {shots.map((shot) => (
          <Sequence key={shot.from} {...shot}>
            <Shot start={shot.from} />
          </Sequence>
        ))}
      </Backdrop>
    </Sequence>
  );
}
