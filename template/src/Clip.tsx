import React, { useEffect, useLayoutEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { BODY, fontsReady, HAND, HEAD } from "./fonts";
import { fit, inOut, MarkOn, Paper, prog, Stroke, textWidth, useT, writeTime } from "./kit";
import { Pencil } from "./Pencil";
import { Backdrop, CoverScene, SCENES } from "./scenes";
import type { Beat, Caption, Focus, Note, Project } from "./types";

type Rect = { x: number; y: number; w: number; h: number };
// Everything that must be read stays in y 130…1560: TikTok / Reels cover the top bar and the bottom 350 px.
const RECT: Record<Beat["type"], Rect> = {
  hook: { x: 60, y: 690, w: 960, h: 700 },
  tall: { x: 0, y: 540, w: 1080, h: 1380 },
  note: { x: 60, y: 140, w: 960, h: 600 },
  sheet: { x: 60, y: 140, w: 960, h: 1290 },
  fold: { x: 60, y: 150, w: 330, h: 400 },
  end: { x: 300, y: 190, w: 480, h: 560 },
  scene: { x: 0, y: 0, w: 1080, h: 1920 },
};
const FACE: Focus = { cx: 0.5, cy: 0.47, zoom: 1 };
const CAPTION_Y = 1500;
/** one frame of the footage, made by scripts/prepare.mjs */
const shot = (n: number) => staticFile(`frames/${String(n).padStart(5, "0")}.jpg`);

/** where each written line sits (px of the frame) — shared by the text and the 3D pencil */
type Line = Note & { x: number; y: number; size: number; w: number; family: string; weight: number; dur: number };
function linesOf(b: Beat): Line[] {
  const n = b.notes ?? [];
  if (!n.length || b.type === "fold" || b.type === "sheet" || b.type === "scene") return [];
  const head = b.type === "hook" || b.type === "end";
  const family = head ? HEAD : HAND, weight = head ? 700 : 400;
  const box = { hook: { x: 80, y: 180, h: 470, w: 900 }, tall: { x: 80, y: 145, h: 375, w: 880 }, note: { x: 110, y: b.title ? 896 : 805, h: b.title ? 515 : 600, w: 800 }, end: { x: 90, y: 810, h: 600, w: 880 } }[b.type as "hook" | "tall" | "note" | "end"];
  const lh = Math.min(box.h / n.length, head ? 230 : 188);
  const size = fit(n.map((l) => l.t), family, weight, Math.min(head ? 165 : 124, lh / (head ? 1.4 : 1.45)), box.w);
  const top = b.type === "note" ? box.y + 6 : box.y + (box.h - lh * n.length) / 2;
  return n.map((l, i) => {
    const w = textWidth(l.t, family, weight, size);
    const x = b.type === "end" ? (1080 - w) / 2 : box.x;
    return { ...l, x, y: top + i * lh + (lh - size * 1.45) / 2, size, w, family, weight, dur: writeTime(l.t) };
  });
}

const Written: React.FC<{ l: Line; ink: string; pencil: string }> = ({ l, ink, pencil }) => {
  const t = useT();
  const p = prog(t, l.at, l.at + l.dur, (x) => x);
  const h = l.size * 1.45;
  if (p <= 0) return null;
  return (
    <div data-fit style={{ position: "absolute", left: l.x, top: l.y, width: l.w, height: h, isolation: "isolate" }}>
      <div style={{ fontFamily: l.family, fontWeight: l.weight, fontSize: l.size, lineHeight: `${h}px`, color: ink, whiteSpace: "nowrap", clipPath: `inset(-30% ${(1 - p) * 104 - 4}% -30% -5%)` }}>{l.t}</div>
      {l.mark && <MarkOn kind={l.mark} w={l.w} h={h} p={prog(t, l.markAt ?? l.at + l.dur + 0.1, (l.markAt ?? l.at + l.dur + 0.1) + 0.45, inOut)} ink={ink} pencil={pencil} />}
    </div>
  );
};

/** The 3D pencil follows the writing; between lines it waits beside the last word */
const Writer: React.FC<{ p: Project }> = ({ p }) => {
  const t = useT();
  const strokes = p.beats.flatMap((b) => linesOf(b).flatMap((l) => {
    const h = l.size * 1.45, mAt = l.markAt ?? l.at + l.dur + 0.1;
    const text = { a: l.at, b: l.at + l.dur, pos: (k: number) => ({ x: l.x + l.w * k, y: l.y + h * (0.66 + 0.12 * Math.sin(k * l.t.length * 3.1)) }) };
    const mark = l.mark && { a: mAt, b: mAt + 0.45, pos: (k: number) => l.mark === "circle"
      ? { x: l.x + l.w * (0.5 + 0.55 * Math.cos(-1.3 - k * 6.3)), y: l.y + h * (0.5 + 0.58 * Math.sin(-1.3 - k * 6.3)) }
      : { x: l.x + l.w * k, y: l.y + h * (l.mark === "highlight" ? 0.55 : 0.98) } };
    return mark ? [text, mark] : [text];
  })).sort((a, b) => a.a - b.a);
  if (!strokes.length) return null;
  const now = strokes.find((s) => t >= s.a && t <= s.b);
  const prev = [...strokes].reverse().find((s) => s.b < t), next = strokes.find((s) => s.a > t);
  const OFF = { x: 1300, y: 1000 };
  let x: number, y: number, lift = 0;
  if (now) ({ x, y } = now.pos((t - now.a) / (now.b - now.a)));
  else {
    const travel = 0.45;
    const beat = p.beats.find((b) => t >= b.from && t < b.to);
    const gone = !prev || !beat || prev.b < beat.from;            // new page: the pencil left with the old one
    const rest = prev ? { x: prev.pos(1).x + 46, y: prev.pos(1).y + 34 } : OFF;
    const leave = beat && prev && next && next.a > beat.to ? prog(t, beat.to - 0.35, beat.to, inOut) : 0;
    const from = gone ? OFF : { x: rest.x + (OFF.x - rest.x) * leave, y: rest.y + (OFF.y - rest.y) * leave };
    const settle = prev && !gone ? prog(t, prev.b, prev.b + 0.25) : 1;
    const base = prev && !gone ? { x: prev.pos(1).x + (from.x - prev.pos(1).x) * settle, y: prev.pos(1).y + (from.y - prev.pos(1).y) * settle } : from;
    const k = next ? prog(t, next.a - travel, next.a, inOut) : 0;
    const to = next ? next.pos(0) : base;
    x = base.x + (to.x - base.x) * k; y = base.y + (to.y - base.y) * k;
    lift = Math.sin(Math.PI * k) * 60;
  }
  if (x > 1250) return null;
  return <Pencil x={x} y={y - lift} color={p.theme.pencil} roll={t * 1.4} lean={0.6 + 0.07 * Math.sin(t * 9) * (now ? 1 : 0.2)} tilt={0.45 + 0.1 * Math.sin(t * 2.2)} />;
};

const Footage: React.FC<{ p: Project; i: number }> = ({ p, i }) => {
  const t = useT();
  const b = p.beats[i], a = p.beats[i - 1]?.type === "scene" ? undefined : p.beats[i - 1];
  const k = a ? prog(t, b.from, b.from + 0.5, inOut) : 1;
  const mix = (x: number, y: number) => x + (y - x) * k;
  const A = RECT[(a ?? b).type], B = RECT[b.type], fa = (a ?? b).focus ?? FACE, fb = b.focus ?? FACE;
  const r = { x: mix(A.x, B.x), y: mix(A.y, B.y), w: mix(A.w, B.w), h: mix(A.h, B.h) };
  const push = 1 + 0.035 * prog(t, b.from, b.to, (x) => x);        // slow push-in so no shot is ever still
  const vw = r.w * mix(fa.zoom, fb.zoom) * push, vh = (vw * p.video!.height) / p.video!.width;
  const left = Math.min(0, Math.max(r.w - vw, r.w / 2 - mix(fa.cx, fb.cx) * vw)), top = Math.min(0, Math.max(r.h - vh, r.h / 2 - mix(fa.cy, fb.cy) * vh));
  const full = mix(A.w === 1080 ? 1 : 0, B.w === 1080 ? 1 : 0);
  const v: React.CSSProperties = { position: "absolute", left, top, width: vw, height: vh };
  const last = Math.floor(p.footageEnd * 30) - 1;
  const still = b.type === "sheet" && b.stillAt !== undefined ? Math.round(b.stillAt * 30) : null;
  return (
    <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, overflow: "hidden", borderRadius: 26 * (1 - full), boxShadow: "0 22px 50px rgba(30,35,50,.24)", outline: `${12 * (1 - full)}px solid #fff` }}>
      <Img src={shot(still !== null && t > b.from + 0.5 ? still : Math.min(last, Math.round(t * 30)))} style={v} />
      {still !== null && <AbsoluteFill style={{ opacity: prog(t, b.from + 0.25, b.from + 0.5) }}><Img src={shot(still)} style={v} /></AbsoluteFill>}
      <div style={{ position: "absolute", left: 22, bottom: b.type === "tall" ? undefined : 18, top: b.type === "tall" ? 20 : undefined, fontFamily: BODY, fontWeight: 600, fontSize: b.type === "fold" ? 22 : 28, color: "#fff", background: "rgba(25,28,36,.62)", padding: "5px 16px", borderRadius: 10, whiteSpace: "nowrap" }}>{p.credit}</div>
    </div>
  );
};

const Pins: React.FC<{ b: Beat; p: Project }> = ({ b, p }) => {
  const t = useT(), r = RECT.sheet;
  return <>{(b.pins ?? []).map((q, i) => {
    const k = prog(t, q.at, q.at + 0.4), px = r.x + q.x * r.w, py = r.y + q.y * r.h;
    const size = fit([q.t], HAND, 400, 62, 400), w = textWidth(q.t, HAND, 400, size) + 52, x = q.side === "left" ? 44 : 1036 - w, y = py - 150;
    if (k <= 0) return null;
    const ex = q.side === "left" ? x + w * 0.6 : x + w * 0.4;
    return <React.Fragment key={i}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <Stroke d={`M ${ex} ${y + 96} Q ${ex} ${py - 10}, ${px} ${py}`} p={k} w={7} color={p.theme.accent} />
        <circle cx={px} cy={py} r={15 * k} fill={p.theme.accent} stroke="#fff" strokeWidth={5} />
      </svg>
      <div data-fit style={{ position: "absolute", left: x, top: y, width: w, textAlign: "center", fontFamily: HAND, fontSize: size, lineHeight: "96px", color: p.theme.ink, background: p.theme.pencil, borderRadius: 12, whiteSpace: "nowrap", opacity: k, translate: `0 ${(1 - k) * 26}px`, rotate: i % 2 ? "1.4deg" : "-1.4deg", boxShadow: "0 10px 22px rgba(30,35,50,.25)" }}>{q.t}</div>
    </React.Fragment>;
  })}</>;
};

/** The summary: the pocket sheet unfolds in 3D, quarter by quarter */
const Fold: React.FC<{ b: Beat; p: Project }> = ({ b, p }) => {
  const t = useT(), n = (b.notes ?? []).slice(0, 4), { ink, pencil, accent } = p.theme;
  const W = 465, H = 390;
  const right = prog(t, n[1]?.at - 0.35, (n[1]?.at ?? 0) + 0.25, inOut), down = prog(t, n[2]?.at - 0.35, (n[2]?.at ?? 0) + 0.25, inOut);
  const size = fit(n.flatMap((x) => x.t.split("|")), HAND, 400, 82, W - 80);
  const cell = (i: number, x: number, y: number) => {
    const c = n[i], k = c ? prog(t, c.at, c.at + 0.45) : 0;
    return <div style={{ position: "absolute", left: x, top: y, width: W, height: H, background: "#fff", boxShadow: "inset 0 0 60px rgba(60,75,100,.10)", borderRight: x ? 0 : "3px solid rgba(40,50,70,.14)", borderBottom: y ? 0 : "3px solid rgba(40,50,70,.14)" }}>
      {c && <>
        <svg width={W} height={H} style={{ position: "absolute" }}><Stroke d={`M 34 78 q 40 -8 86 0`} p={k} w={14} color={pencil} /></svg>
        <div data-fit style={{ position: "absolute", left: 40, right: 24, top: 100, fontFamily: HAND, fontSize: size, lineHeight: 1.42, color: ink, whiteSpace: "nowrap", opacity: k }}>{c.t.split("|").map((s, j) => <div key={j} style={{ color: j ? accent : ink }}>{s}</div>)}</div>
      </>}
    </div>;
  };
  const flap: React.CSSProperties = { position: "absolute", transformStyle: "preserve-3d", backfaceVisibility: "hidden" };
  const tilt = 10 * (1 - prog(t, b.from, b.to, (x) => x));
  return (
    <div style={{ position: "absolute", left: 75, top: 610, width: W * 2, height: H * 2, perspective: 2200 }}>
      <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", transform: `rotateX(${tilt}deg) rotateY(${-tilt * 0.7}deg) translateY(${(1 - prog(t, b.from + 0.1, b.from + 0.6)) * 500}px)`, filter: "drop-shadow(0 26px 34px rgba(30,35,50,.24))" }}>
        {cell(0, 0, 0)}
        <div style={{ ...flap, left: 0, top: 0, transformOrigin: `${W}px 50%`, transform: `rotateY(${(1 - right) * 178}deg)`, opacity: right > 0.02 ? 1 : 0, width: W * 2, height: H }}>{cell(1, W, 0)}</div>
        <div style={{ ...flap, left: 0, top: 0, transformOrigin: `50% ${H}px`, transform: `rotateX(${(down - 1) * 178}deg)`, opacity: down > 0.02 ? 1 : 0, width: W * 2, height: H * 2 }}>{cell(2, 0, H)}{cell(3, W, H)}</div>
      </div>
    </div>
  );
};

const Caps: React.FC<{ caps: Caption[]; pencil: string }> = ({ caps, pencil }) => {
  const t = useT(), c = caps.find((x) => t >= x.s && t < x.e);
  if (!c) return null;
  const lines = c.t.split("|"), size = fit(lines, BODY, 700, 62, 850), k = prog(t, c.s, c.s + 0.16);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: CAPTION_Y, display: "flex", justifyContent: "center", translate: `0 ${lines.length > 1 ? -42 : 0}px` }}>
      <div data-fit style={{ background: "#fff", borderRadius: 16, padding: "12px 34px", fontFamily: BODY, fontWeight: 700, fontSize: size, lineHeight: 1.45, color: "#20232b", textAlign: "center", whiteSpace: "nowrap", boxShadow: "0 10px 30px rgba(20,25,40,.22)", opacity: 0.4 + 0.6 * k, translate: `0 ${(1 - k) * 12}px` }}>
        {lines.map((l, i) => {
          const j = c.hi ? l.indexOf(c.hi) : -1;
          return <div key={i}>{j < 0 ? l : <>{l.slice(0, j)}<span style={{ backgroundImage: `linear-gradient(${pencil},${pencil})`, backgroundRepeat: "no-repeat", backgroundPosition: "0 82%", backgroundSize: `${prog(t, c.s + 0.1, c.s + 0.4) * 100}% 58%` }}>{c.hi}</span>{l.slice(j + c.hi!.length)}</>}</div>;
        })}
      </div>
    </div>
  );
};

const Page: React.FC<{ b: Beat; p: Project }> = ({ b, p }) => {
  const t = useT(), { ink, pencil, accent } = p.theme;
  const o = b.from === 0 ? 1 : prog(t, b.from, b.from + 0.3);
  const y = b.type === "note" ? 792 : b.type === "fold" ? 200 : 0;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      {b.type === "note" && <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <Stroke d="M 74 786 C 300 778, 760 792, 1008 784 L 1004 1424 C 700 1432, 300 1418, 78 1428 Z" p={prog(t, b.from + 0.15, b.from + 0.9, inOut)} w={4} color={ink} opacity={0.75} />
      </svg>}
      {b.title && b.type !== "tall" && <div data-fit style={{ position: "absolute", left: b.type === "fold" ? 430 : 110, top: y, width: b.type === "fold" ? 590 : 860, fontFamily: HEAD, fontWeight: 700, fontSize: fit(b.title.split("|"), HEAD, 700, b.type === "fold" ? 92 : 66, b.type === "fold" ? 570 : 800), lineHeight: 1.4, color: accent, opacity: prog(t, b.from + 0.2, b.from + 0.5) }}>{b.title.split("|").map((s) => <div key={s}>{s}</div>)}</div>}
      {linesOf(b).map((l, i) => <Written key={i} l={l} ink={ink} pencil={pencil} />)}
      {b.type === "fold" && <Fold b={b} p={p} />}
    </AbsoluteFill>
  );
};

/** Text that reaches the edge of the frame is reported by `npm run stills` */
const useOverflowCheck = () => {
  const f = useCurrentFrame();
  useLayoutEffect(() => {
    document.querySelectorAll<HTMLElement>("[data-fit]").forEach((e) => {
      const r = e.getBoundingClientRect(), s = innerWidth / 1080;
      if (r.width && (r.left < 20 * s || r.right > 1060 * s)) console.warn(`[overflow] frame ${f} "${e.textContent?.slice(0, 40)}" ${Math.round(r.left / s)}…${Math.round(r.right / s)}`);
    });
  });
};
const useFonts = () => {
  const [ok, set] = useState(false), [h] = useState(() => delayRender("fonts"));
  useEffect(() => { fontsReady.then(() => { set(true); }); }, []);
  useEffect(() => { if (ok) continueRender(h); }, [ok, h]);
  return ok;
};

const isDraft = (p: Project) => p.approved !== undefined && !(p.approved && p.approvedBy && p.approvedOn);
/** Stays on the picture until a pharmacist has approved the script ("approved": true + approvedBy + approvedOn) */
const Draft = () => <div style={{ position: "absolute", left: 0, right: 0, top: 56, textAlign: "center" }}><span style={{ fontFamily: BODY, fontWeight: 700, fontSize: 32, color: "#20232b", background: "#ffd92b", borderRadius: 10, padding: "8px 22px" }}>ร่าง รอเภสัชกรตรวจบท</span></div>;

export const Clip: React.FC<{ p: Project }> = ({ p }) => {
  const t = useT(), ok = useFonts();
  useOverflowCheck();
  const i = Math.max(0, p.beats.findIndex((b) => t >= b.from && t < b.to)), b = p.beats[i];
  if (!ok) return null;
  const Designed = b.type === "scene" ? SCENES[b.scene ?? ""] : null;
  if (b.type === "scene" && !Designed) throw new Error(`src/scenes.tsx has no scene "${b.scene}"`);
  return (
    <AbsoluteFill style={{ backgroundColor: p.theme.paper }}>
      {p.look === "free" ? <Backdrop p={p} b={b} t={t} len={p.duration} /> : <Paper color={p.theme.paper} />}
      {Designed && <Designed key={i} p={p} b={b} t={t - b.from} len={b.to - b.from} />}
      {b.type === "tall" || b.type === "scene" ? null : <Page b={b} p={p} />}
      {b.type !== "scene" && p.video && <Footage p={p} i={i} />}
      {b.type === "tall" && <Page b={b} p={p} />}
      {b.type === "sheet" && <Pins b={b} p={p} />}
      <Writer p={p} />
      {!b.hideCaptions && <Caps caps={p.captions} pencil={p.theme.pencil} />}
      {isDraft(p) && <Draft />}
      {p.voice !== false && <Sequence durationInFrames={Math.floor(p.footageEnd * 30)} layout="none"><Audio src={staticFile("voice.wav")} /></Sequence>}
      <Audio src={staticFile("sfx.wav")} />
    </AbsoluteFill>
  );
};

export const Cover: React.FC<{ p: Project }> = ({ p }) => {
  const ok = useFonts(), { cover: c, theme } = p;
  if (!ok) return null;
  if (!p.video || !c.focus) return <AbsoluteFill style={{ backgroundColor: theme.paper }}><Backdrop p={p} b={p.beats[0]} t={0} len={1} /><CoverScene p={p} b={p.beats[0]} t={1} len={1} />{isDraft(p) && <Draft />}</AbsoluteFill>;
  const size = fit(c.lines, HEAD, 700, 190, 940), vw = 1080 * c.focus.zoom, vh = (vw * p.video.height) / p.video.width, H = 1240;
  return (
    <AbsoluteFill style={{ backgroundColor: theme.paper, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 1920 - H, width: 1080, height: H, overflow: "hidden" }}>
        <Img src={shot(Math.round((c.stillAt ?? 0) * 30))} style={{ position: "absolute", width: vw, height: vh, left: Math.min(0, Math.max(1080 - vw, 540 - c.focus.cx * vw)), top: Math.min(0, Math.max(H - vh, H / 2 - c.focus.cy * vh)) }} />
      </div>
      <div style={{ position: "absolute", left: -20, right: -20, top: 0, height: 730, overflow: "hidden", clipPath: "polygon(0 0,100% 0,100% 95%,82% 98%,63% 94.5%,41% 98%,20% 95.5%,0 99%)" }}><Paper color={theme.paper} /></div>
      <div style={{ position: "absolute", left: 70, top: 190 }}>{c.lines.map((l, i) => <div key={l} style={{ position: "relative", width: "max-content", isolation: "isolate", fontFamily: HEAD, fontWeight: 700, fontSize: size, lineHeight: 1.38, whiteSpace: "nowrap", color: theme.ink }}>{l}{i === c.lines.length - 1 && <MarkOn kind="highlight" w={textWidth(l, HEAD, 700, size)} h={size * 1.38} p={1} ink={theme.ink} pencil={theme.pencil} />}</div>)}</div>
      <Pencil x={760} y={640} color={theme.pencil} roll={0.5} />
      <div style={{ position: "absolute", left: 40, bottom: 330, fontFamily: BODY, fontWeight: 600, fontSize: 32, color: "#fff", background: "rgba(25,28,36,.62)", padding: "6px 18px", borderRadius: 10 }}>{p.credit}</div>
    </AbsoluteFill>
  );
};
