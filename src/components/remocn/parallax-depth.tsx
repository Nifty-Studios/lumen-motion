// Adapted from https://remocn.dev/r/parallax-depth.json for the fixed 1280 x 720, 60 fps composition.
import type React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate } from "remotion";
export type ParallaxDepthLayer = {
  /** Full-frame content of the layer. Leave room past the edges for the truck. */
  content: React.ReactNode;
  /** Distance from the camera. 1 is nearest; larger values move less. */
  depth: number;
};

// Only the custom-layer path is needed. The stock random hills and
// timeline hooks are intentionally excluded.
export function ParallaxDepth({
  layers,
  distance = 0.5,
  push = 0.16,
  direction = 1,
  skyColor = "#111111",
}: {
  layers: ParallaxDepthLayer[];
  distance?: number;
  push?: number;
  direction?: 1 | -1;
  skyColor?: string;
}) {
  const frame = useCurrentFrame();
  const width = 1280;
  const stack = [...layers].sort((a, b) => b.depth - a.depth);
  // 60 catalog frames at 30 fps. The last camera position holds after frame 120.
  const move = interpolate(frame, [0, 12, 30, 54, 78, 102, 120], [0, 0.018, 0.13, 0.455, 0.797, 0.963, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // End on the original registration of the two paintings.
  const camX = (move - 1) * distance * width * direction;
  const camZ = (move - 1) * push;

  return (
    <AbsoluteFill style={{ backgroundColor: skyColor, overflow: "hidden" }}>
      {stack.map((layer, i) => {
        const depth = Math.max(0.2, layer.depth);
        // Pinhole camera: scale and offset both fall off with 1 / depth.
        const scale = depth / Math.max(0.05, depth - camZ);
        const x = (-camX * scale) / depth;
        return (
          <AbsoluteFill
            key={i}
            style={{
              transform: `translateX(${x}px) scale(${scale})`,
              transformOrigin: "50% 55%",
            }}
          >
            {layer.content}
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
}
