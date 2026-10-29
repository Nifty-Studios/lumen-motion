// First-launch welcome: night gives way to dawn, the sun rises in the corner, clouds drift
// in, "Lumen" assembles, and a frosted page slides up and starts writing itself.
// Works in landscape (desktop) and portrait (phone): sizes come from the frame.

import { loadFont as loadFraunces } from "@remotion/google-fonts/Fraunces";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { AbsoluteFill, Easing, interpolate, interpolateColors, random, spring, useCurrentFrame, useVideoConfig } from "remotion";

const { fontFamily: serif } = loadFraunces("normal", { weights: ["300", "600"], subsets: ["latin"] });
const { fontFamily: sans } = loadInter("normal", { weights: ["400", "500"], subsets: ["latin"] });

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const smooth = Easing.bezier(0.16, 1, 0.3, 1);

const STARS = Array.from({ length: 90 }, (_, i) => ({
  x: random(`x${i}`),
  y: random(`y${i}`) * 0.7,
  size: 1 + random(`s${i}`) * 2.4,
  phase: random(`p${i}`) * Math.PI * 2,
}));

const LINES = ["Morning pages", "Ideas for the trip", "Call mum on Sunday"];

export const Welcome: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const unit = Math.min(width, height);
  const portrait = height > width;

  // Night -> dawn -> soft morning.
  const dawn = interpolate(frame, [0.4 * fps, 3.6 * fps], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const top = interpolateColors(dawn, [0, 0.55, 1], ["#060816", "#1b2550", "#2f5d9e"]);
  const mid = interpolateColors(dawn, [0, 0.55, 1], ["#0d1230", "#5a4a7a", "#8fb3d9"]);
  const horizon = interpolateColors(dawn, [0, 0.55, 1], ["#141a3a", "#f09a6b", "#f6d9ae"]);

  // The sun rises in the top-right corner, as it sits in the app.
  const rise = spring({ frame: frame - 0.6 * fps, fps, config: { damping: 200 }, durationInFrames: 3.2 * fps });
  const sunX = width * (portrait ? 0.74 : 0.82);
  const sunY = interpolate(rise, [0, 1], [height * 1.1, height * (portrait ? 0.16 : 0.2)]);
  const sunSize = unit * 0.13;

  const letters = "Lumen".split("");
  const titleStart = 1.9 * fps;
  const cardIn = spring({ frame: frame - 3.9 * fps, fps, config: { damping: 18, mass: 0.8 } });
  const fadeOut = interpolate(frame, [durationInFrames - 0.6 * fps, durationInFrames], [1, 0], clamp);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${top} 0%, ${mid} 58%, ${horizon} 100%)`, opacity: fadeOut, overflow: "hidden" }}>
      {/* Stars fade as the sky warms. */}
      {STARS.map((s, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: s.x * width,
            top: s.y * height,
            width: s.size,
            height: s.size,
            borderRadius: "50%",
            background: "#fff",
            opacity: (1 - dawn) * (0.45 + 0.55 * Math.abs(Math.sin(frame / 14 + s.phase))),
          }}
        />
      ))}

      {/* Sun: glow, then the disc. */}
      <div
        style={{
          position: "absolute",
          left: sunX - sunSize * 3,
          top: sunY - sunSize * 3,
          width: sunSize * 6,
          height: sunSize * 6,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,214,150,0.55) 0%, rgba(255,190,120,0.18) 32%, rgba(255,190,120,0) 70%)",
          scale: String(1 + 0.04 * Math.sin(frame / 12)),
        }}
      />
      <div
        style={{
          position: "absolute",
          left: sunX - sunSize / 2,
          top: sunY - sunSize / 2,
          width: sunSize,
          height: sunSize,
          borderRadius: "50%",
          background: "radial-gradient(circle at 40% 38%, #fffdf3 0%, #fff0c8 55%, #ffc98a 100%)",
          boxShadow: "0 0 80px 20px rgba(255,200,140,0.45)",
        }}
      />

      {/* Clouds drift in from the left and settle near the sun. */}
      {[0, 1, 2].map((i) => {
        const drift = interpolate(frame, [0, durationInFrames], [-0.35 + i * 0.22, 0.05 + i * 0.3], clamp);
        const w = unit * (0.42 - i * 0.07);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: drift * width,
              top: height * (0.12 + i * 0.09),
              width: w,
              height: w * 0.32,
              borderRadius: w,
              background: `rgba(255,255,255,${0.1 + dawn * 0.22})`,
              filter: `blur(${unit * 0.02}px)`,
            }}
          />
        );
      })}

      {/* The name, letter by letter. */}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: portrait ? "flex-start" : "center", paddingTop: portrait ? height * 0.34 : 0 }}>
        <div style={{ marginTop: portrait ? 0 : -unit * 0.16, display: "flex", fontFamily: serif, fontWeight: 600, fontSize: unit * 0.17, color: "#fffaf0", letterSpacing: "-0.02em" }}>
          {letters.map((ch, i) => {
            const t = frame - titleStart - i * 0.09 * fps;
            return (
              <span
                key={i}
                style={{
                  display: "inline-block",
                  opacity: interpolate(t, [0, 0.5 * fps], [0, 1], clamp),
                  translate: `0px ${interpolate(t, [0, 0.7 * fps], [unit * 0.05, 0], { ...clamp, easing: smooth })}px`,
                  filter: `blur(${interpolate(t, [0, 0.6 * fps], [unit * 0.012, 0], clamp)}px)`,
                  textShadow: "0 8px 40px rgba(20,20,60,0.35)",
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
        <div
          style={{
            fontFamily: serif,
            fontWeight: 300,
            fontSize: unit * 0.042,
            color: "rgba(255,250,240,0.86)",
            marginTop: unit * 0.01,
            opacity: interpolate(frame, [3 * fps, 3.8 * fps], [0, 1], clamp),
            translate: `0px ${interpolate(frame, [3 * fps, 3.9 * fps], [unit * 0.02, 0], { ...clamp, easing: smooth })}px`,
          }}
        >
          Your notes, under your own sky.
        </div>
      </AbsoluteFill>

      {/* A frosted page slides up and starts writing. */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          bottom: portrait ? height * 0.12 : -unit * 0.05,
          width: portrait ? width * 0.82 : unit * 0.82,
          translate: `-50% ${interpolate(cardIn, [0, 1], [unit * 0.6, 0])}px`,
          borderRadius: unit * 0.035,
          padding: `${unit * 0.035}px ${unit * 0.045}px ${unit * 0.06}px`,
          background: "rgba(16,20,40,0.42)",
          backdropFilter: "blur(24px)",
          boxShadow: "0 30px 80px -20px rgba(0,0,0,0.45)",
          fontFamily: sans,
          color: "rgba(255,255,255,0.92)",
        }}
      >
        <div style={{ fontFamily: serif, fontWeight: 600, fontSize: unit * 0.04, marginBottom: unit * 0.02 }}>Today</div>
        {LINES.map((line, i) => {
          const start = 4.5 * fps + i * 0.55 * fps;
          const chars = Math.floor(interpolate(frame, [start, start + 0.5 * fps], [0, line.length], clamp));
          const typing = frame >= start && chars < line.length;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: unit * 0.018, fontSize: unit * 0.03, height: unit * 0.05, opacity: frame >= start ? 1 : 0 }}>
              <div
                style={{
                  width: unit * 0.024,
                  height: unit * 0.024,
                  borderRadius: unit * 0.007,
                  background: i === 0 && frame > start + 0.9 * fps ? "#8ab4ff" : "rgba(255,255,255,0.22)",
                }}
              />
              <span>
                {line.slice(0, chars)}
                {typing ? <span style={{ opacity: Math.round(frame / 6) % 2 ? 1 : 0.2 }}>|</span> : null}
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
