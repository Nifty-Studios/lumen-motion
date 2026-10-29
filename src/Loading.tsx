// The loading mark: a breathing sun with slowly turning rays and three orbiting motes on
// Lumen's night blue. Every motion completes a whole cycle per loop, so it repeats seamlessly.

import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

export const Loading: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const unit = Math.min(width, height);
  const t = (frame / durationInFrames) * Math.PI * 2; // one full turn per loop
  const cx = width / 2;
  const cy = height / 2;
  const disc = unit * 0.2;

  return (
    <AbsoluteFill style={{ background: "#0b0c1a" }}>
      {/* Halo breathes twice per loop. */}
      <div
        style={{
          position: "absolute",
          left: cx - disc * 1.9,
          top: cy - disc * 1.9,
          width: disc * 3.8,
          height: disc * 3.8,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,205,140,0.42) 0%, rgba(255,190,120,0.12) 40%, rgba(255,190,120,0) 70%)",
          scale: String(1 + 0.08 * Math.sin(t * 2)),
        }}
      />
      {/* Eight rays turn by one ray-gap (45 degrees) per loop: seamless. */}
      <div style={{ position: "absolute", left: cx, top: cy, rotate: `${(frame / durationInFrames) * 45}deg` }}>
        {Array.from({ length: 8 }, (_, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: -unit * 0.007,
              top: -disc * 1.05,
              width: unit * 0.014,
              height: disc * 0.22,
              borderRadius: unit,
              background: "#ffd9a0",
              opacity: 0.35 + 0.35 * Math.sin(t + (i * Math.PI) / 4) ** 2,
              transformOrigin: `${unit * 0.007}px ${disc * 1.05}px`,
              rotate: `${i * 45}deg`,
            }}
          />
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          left: cx - disc / 2,
          top: cy - disc / 2,
          width: disc,
          height: disc,
          borderRadius: "50%",
          background: "radial-gradient(circle at 40% 38%, #fffdf3 0%, #fff0c8 55%, #ffc98a 100%)",
          boxShadow: "0 0 50px 10px rgba(255,200,140,0.35)",
          scale: String(1 + 0.035 * Math.sin(t * 2)),
        }}
      />
      {/* Three motes orbit once per loop. */}
      {[0, 1, 2].map((i) => {
        const a = t + (i * Math.PI * 2) / 3;
        const r = disc * 1.45;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: cx + Math.cos(a) * r - unit * 0.012,
              top: cy + Math.sin(a) * r * 0.9 - unit * 0.012,
              width: unit * 0.024,
              height: unit * 0.024,
              borderRadius: "50%",
              background: "#9fb8ff",
              opacity: 0.55 + 0.45 * Math.sin(a),
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
