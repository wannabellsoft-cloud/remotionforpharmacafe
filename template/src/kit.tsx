import React, { useMemo } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import type { Mark } from "./types";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const out = Easing.bezier(0.16, 1, 0.3, 1);
export const inOut = Easing.bezier(0.65, 0, 0.35, 1);
/** 0→1 between two times (seconds) */
export const prog = (t: number, a: number, b: number, easing = out) => interpolate(t, [a, b], [0, 1], { ...clamp, easing });
export const useT = () => useCurrentFrame() / 30;

let ctx: CanvasRenderingContext2D | null = null;
export const textWidth = (s: string, family: string, weight: number, size: number) => {
  if (typeof document === "undefined") return size * s.length * 0.5;
  ctx ??= document.createElement("canvas").getContext("2d");
  ctx!.font = `${weight} ${size}px ${family}`;
  return ctx!.measureText(s).width;
};
/** biggest size ≤ max at which every line fits — Thai titles never run off the frame */
export const fit = (lines: string[], family: string, weight: number, max: number, width: number) =>
  Math.min(max, Math.floor((width / Math.max(1, ...lines.map((l) => textWidth(l, family, weight, 100)))) * 97));

/** how long the pencil needs for a line (seconds) — the sound script uses the same formula */
export const writeTime = (s: string) => Math.min(1.1, Math.max(0.35, [...new Intl.Segmenter("th").segment(s)].length * 0.05));

/** Thai words for captions; never breaks inside a word */
export const words = (s: string) => [...new Intl.Segmenter("th", { granularity: "word" }).segment(s)].map((x) => x.segment);

/** A hand-drawn line: slightly bent, drawn on by `p` */
export const Stroke: React.FC<{ d: string; p: number; w?: number; color: string; opacity?: number }> = ({ d, p, w = 5, color, opacity = 1 }) =>
  p <= 0 ? null : <path d={d} pathLength={1} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1.1" strokeDashoffset={1 - p} opacity={opacity} />;

/** The pharmacist's own marks: circle / underline / highlighter over a written line */
export const MarkOn: React.FC<{ kind: Mark; w: number; h: number; p: number; ink: string; pencil: string }> = ({ kind, w, h, p, ink, pencil }) => {
  if (kind === "highlight")
    return <div style={{ position: "absolute", left: -10, top: h * 0.2, height: h * 0.66, width: (w + 20) * p, background: pencil, opacity: 0.75, borderRadius: 6, zIndex: -1, rotate: "-0.6deg" }} />;
  const d = kind === "underline"
    ? `M2 ${h - 4} C ${w * 0.3} ${h + 4}, ${w * 0.7} ${h - 10}, ${w} ${h - 2}`
    : `M ${w * 0.62} ${-h * 0.04} C ${-w * 0.02} ${-h * 0.12}, ${-w * 0.1} ${h * 0.3}, ${-w * 0.03} ${h * 0.66} C ${w * 0.06} ${h * 1.12}, ${w * 0.98} ${h * 1.12}, ${w * 1.03} ${h * 0.52} C ${w * 1.06} ${h * 0.08}, ${w * 0.7} ${-h * 0.1}, ${w * 0.4} ${h * 0.02}`;
  return <svg width={w} height={h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}><Stroke d={d} p={p} w={6} color={ink} /></svg>;
};

/** White sheet folded in eight, like the one pharmacists keep in the coat pocket */
export const Paper: React.FC<{ color: string }> = ({ color }) => {
  const folds = useMemo(() => [
    "linear-gradient(90deg, transparent calc(50% - 26px), rgba(40,50,70,.07) 50%, rgba(255,255,255,.9) calc(50% + 2px), transparent calc(50% + 40px))",
    ...[26, 51, 76].map((y) => `linear-gradient(180deg, transparent calc(${y}% - 30px), rgba(40,50,70,.065) ${y}%, rgba(255,255,255,.9) calc(${y}% + 2px), transparent calc(${y}% + 44px))`),
    "linear-gradient(160deg, rgba(255,255,255,.65), rgba(60,75,100,.09))",
  ].join(","), []);
  return <div style={{ position: "absolute", inset: 0, backgroundColor: color, backgroundImage: folds }} />;
};
