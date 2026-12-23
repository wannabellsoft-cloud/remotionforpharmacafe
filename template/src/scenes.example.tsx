/** "ยาบางเม็ด ทำไมห้ามบด" — one 3D pill world: coral capsule, cream beads, deep green stomach light. */
import React from "react";
import { Beads, Capsule, Curve, inOut, prog, rnd, Stage, Tablet, Title, type Scene } from "./blocks";
import { BODY, SOFT } from "./fonts";

const CREAM = "#fff2dc", CORAL = "#ff6f4e", AMBER = "#ffc24b", ACID = "#a6e05a";
const lin = (x: number) => x;
const T = (o: Omit<React.ComponentProps<typeof Title>, "font" | "weight" | "color">) => <Title font={SOFT} weight={600} color={CREAM} {...o} />;
const Note: React.FC<{ x: number; y: number; o: number; c?: string; size?: number; children: React.ReactNode }> = ({ x, y, o, c = CREAM, size = 40, children }) =>
  <div data-fit style={{ position: "absolute", left: x, top: y, fontFamily: BODY, fontWeight: 700, fontSize: size, lineHeight: 1.4, color: c, opacity: o, whiteSpace: "nowrap" }}>{children}</div>;

export const Backdrop: Scene = ({ t }) => (
  <div style={{ position: "absolute", inset: 0, background: `radial-gradient(900px 1000px at ${50 + 6 * Math.sin(t * 0.4)}% ${50 + 3 * Math.cos(t * 0.3)}%, #1b6a68 0%, #0f4347 48%, #0a2b30 100%)` }} />
);

const Hook: Scene = ({ t }) => { const shake = t > 1 && t < 1.5 ? Math.sin(t * 90) * 0.06 : 0; return <>
  <Stage><Tablet color={CORAL} scale={2.05 + 0.08 * t} position={[shake, -0.7, 0]} rotation={[1.05 + 0.14 * Math.sin(t * 1.3), 0, 0.5 + t * 0.22]} />
    <Beads n={26} color={AMBER} at={(i) => [(rnd(i) - 0.5) * 7, ((rnd(i + 40) * 11 + t * (0.25 + rnd(i + 9) * 0.4)) % 11) - 5.5, -3 - rnd(i + 3) * 3, 0.05 + rnd(i + 5) * 0.09]} /></Stage>
  <T lines={["ยาบางเม็ด", "ห้ามบด!"]} t={t} at={-0.35} y={190} max={210} accent={AMBER} /></>; };

const Slow: Scene = ({ t, len }) => <>
  <Stage><group rotation={[0.12, t * 0.35, 0.3 + 0.05 * Math.sin(t)]} position={[0, -0.25, 0]}><Capsule a={CORAL} b={CREAM} glass={0.42} scale={1.35} />
      <Beads n={46} color={AMBER} at={(i) => { const a = rnd(i) * 6.28, q = Math.sqrt(rnd(i + 70)) * 0.52; return i % 6 === 0 && t > 0.8 + (i / 46) * (len - 1.5) ? [0, 0, 0, 0] : [q * Math.cos(a), -1.75 + rnd(i + 33) * 3.5, q * Math.sin(a), 0.15]; }} /></group>
    <Beads n={8} color={AMBER} at={(i) => { const q = t - 0.8 - i * ((len - 1.5) / 8); return q < 0 ? [0, 0, 0, 0] : [-0.35 + 0.25 * Math.sin(i * 2 + q * 1.6), -2.2 - q * 0.9, 0.7, 0.15]; }} /></Stage>
  <T lines={["ออกฤทธิ์นาน", "ค่อยๆ ปล่อยยา"]} t={t} at={0.1} y={170} max={140} accent={AMBER} /></>;

const Burst: Scene = ({ t }) => { const q = Math.max(0, t - 1.1), k = 1 - Math.exp(-q * 1.7), press = prog(t, 0.5, 1.1, inOut); return <>
  <Stage><group rotation={[0.12, 0.6, 1.25]} position={[t > 0.8 && q <= 0 ? Math.sin(t * 80) * 0.05 : 0, -0.5, 0]}>
      <Capsule a={CORAL} b={CREAM} glass={0.55} open={k * 6.4} scale={1.35 - press * 0.12} /></group>
    <Beads n={150} color={AMBER} at={(i) => { const a = rnd(i) * 6.28, e = Math.acos(2 * rnd(i + 200) - 1), r = 0.42 + k * (1.2 + rnd(i + 77) * 4.4); return [r * Math.sin(e) * Math.cos(a), Math.min(2.2 - rnd(i + 60) * 0.7, -0.5 + r * Math.cos(e)) - q * q * 0.06, r * Math.sin(e) * Math.sin(a) * 0.7, 0.13 + 0.05 * rnd(i + 8)]; }} /></Stage>
  <T lines={t < 2.7 ? ["บดแล้ว…"] : ["ยาออกมา", "พร้อมกันหมด"]} t={t < 2.7 ? t : t - 2.7} at={0.05} y={170} max={150} accent={t < 2.7 ? undefined : AMBER} /></>; };

const CurveScene: Scene = ({ t }) => { const X = 110, Y = 560, W = 860, H = 760, p = prog(t, 0.3, 2.6, lin); return <>
  <T lines={["ระดับยาในเลือด"]} t={t} at={0} y={190} max={120} />
  <div style={{ position: "absolute", left: X, top: Y, width: W, height: H * 0.3, background: "linear-gradient(rgba(255,111,78,.5),rgba(255,111,78,.12))", opacity: prog(t, 0.1, 0.5) }} />
  <div style={{ position: "absolute", left: X, top: Y, width: 5, height: H, background: CREAM, opacity: 0.6 }} /><div style={{ position: "absolute", left: X, top: Y + H, width: W, height: 5, background: CREAM, opacity: 0.6 }} />
  <Curve x={X} y={Y} w={W} h={H} p={p} color={AMBER} f={(x) => 0.4 * (1 - Math.exp(-x * 7)) * (1 - 0.25 * x)} />
  <Curve x={X} y={Y} w={W} h={H} p={p} color={CORAL} width={16} f={(x) => 0.92 * ((x / 0.17) * Math.exp(1 - x / 0.17)) ** 1.15} />
  <Note x={X + 330} y={Y + 24} o={prog(t, 0.8, 1.1)} size={48}>เสี่ยงเป็นพิษ</Note><Note x={X + 480} y={Y + 306} o={prog(t, 1.6, 2)} c={CORAL} size={48}>บดหรือเคี้ยว</Note><Note x={X + 560} y={Y + 425} o={prog(t, 1.9, 2.3)} c={AMBER} size={48}>กลืนทั้งเม็ด</Note>
  <Note x={X + 560} y={Y + H + 16} o={prog(t, 0.3, 0.6)} size={34}>เวลา</Note><Note x={X} y={Y + H + 16} o={0.75 * prog(t, 0.3, 0.6)} size={34}>ภาพอธิบาย ไม่ใช่ข้อมูลจริง</Note></>; };

const Shield: Scene = ({ t, len }) => { const cut = len * 0.74, gone = prog(t, cut, cut + 0.35), bite = prog(t, cut + 0.3, len, lin); return <>
  <Stage><group position={[0, -0.1, 0]} rotation={[1.0 + 0.1 * Math.sin(t), 0, t * 0.25]}>{gone < 0.5 && <Tablet color={CREAM} scale={1.45} />}{gone < 1 && <Tablet color={CORAL} opacity={0.42 * (1 - gone)} scale={1.95 + gone * 1.2} thick={0.46} />}</group>
    {gone >= 0.5 && <Beads n={90} color={CREAM} at={(i) => { const a = rnd(i) * 6.28, r = Math.sqrt(rnd(i + 11)) * (1.3 + 0.7 * bite); return [r * Math.cos(a), -0.1 + r * Math.sin(a) * 0.8, rnd(i + 3) * 0.6, (0.1 + 0.16 * rnd(i + 8)) * (1 - bite * 0.75)]; }} />}
    <Beads n={34} color={ACID} at={(i) => { const cyc = 1.5 + rnd(i) * 0.9, q = ((t + rnd(i + 50) * cyc) % cyc) / cyc, a = rnd(i + 20) * 6.28, wall = 2.15 * (1 - gone) + 0.75 * gone, r = q < 0.6 ? 6 - (6 - wall) * (q / 0.6) : gone > 0.5 ? wall : wall + (q - 0.6) * 7; return [r * Math.cos(a), -0.1 + r * Math.sin(a), 0.9, r * Math.sin(a) > 2.3 ? 0 : gone > 0.5 && q > 0.6 ? 0 : 0.11 + rnd(i + 4) * 0.07]; }} /></Stage>
  <T lines={t < cut ? ["ยาเคลือบ", "มีเกราะกันกรด"] : ["บดแล้ว", "เกราะหายไป"]} t={t < cut ? t : t - cut} at={0.05} y={170} max={140} accent={AMBER} />
  <div style={{ position: "absolute", left: 90, top: 1340, background: ACID, color: "#0c3338", fontFamily: BODY, fontWeight: 700, fontSize: 40, borderRadius: 30, padding: "4px 26px", opacity: prog(t, 1.2, 1.6) * (1 - gone) }}>กรดในกระเพาะ</div></>; };

const Names: Scene = ({ t }) => { const late = prog(t, 5.9, 6.3); return <>
  <T lines={["เห็นตัวย่อนี้", "ให้ระวัง"]} t={t} at={0} y={170} max={135} accent={AMBER} />
  {["MR", "SR", "XL", "LA"].map((s, i) => { const k = prog(t, 1 + i * 0.45, 1.3 + i * 0.45); return <div key={s} style={{ position: "absolute", left: 90 + (i % 2) * 465, top: 610 + Math.floor(i / 2) * 330, width: 435, height: 290, borderRadius: 145, background: i % 3 === 0 ? CORAL : CREAM, color: i % 3 === 0 ? CREAM : "#0f4347", fontFamily: SOFT, fontWeight: 600, fontSize: 170, lineHeight: "280px", textAlign: "center", opacity: k * (1 - late * 0.9), scale: String(1.5 - 0.5 * k), rotate: `${Math.sin(t * 1.2 + i) * 1.6}deg` }}>{s}</div>; })}
  {late > 0 && <div style={{ opacity: late }}><T lines={["ดูแค่ชื่อ", "ยังไม่พอ"]} t={t - 5.9} at={0} y={740} max={190} accent={AMBER} /></div>}</>; };

const Ask: Scene = ({ t }) => { const q = prog(t, 5, 5.5, inOut); return <>
  <Stage><group position={[0, -0.5 + q * 6.5, 0]} rotation={[0.1, t * 0.8, 0.45 + 0.08 * Math.sin(t * 1.4)]}><Capsule a={CORAL} b={CREAM} scale={1.5} /></group></Stage>
  {t < 5 ? <T lines={["กลืนไม่ลง?", "ถามเภสัชก่อน"]} t={t} at={0.05} y={170} max={150} accent={AMBER} /> : <><T lines={["คุณเคยบดยา", "กินเองไหม?"]} t={t - 5.1} at={0} y={640} max={165} accent={AMBER} />
    <Note x={84} y={1180} o={prog(t, 5.7, 6)} size={36}>ที่มา: NHS และ NHS Specialist Pharmacy Service</Note></>}</>; };

export const CoverScene: Scene = () => <><Stage><Capsule a={CORAL} b={CREAM} glass={0.7} open={2.3} scale={1.35} position={[0, -2.1, 0]} rotation={[0.1, 0.5, 0.7]} />
    <Beads n={120} color={AMBER} at={(i) => { const a = rnd(i) * 6.28, r = Math.sqrt(rnd(i + 90)) * 2.7; return [r * Math.cos(a), -2.1 + r * Math.sin(a) * 0.9, (rnd(i + 5) - 0.5) * 2, 0.1 + 0.09 * rnd(i + 2)]; }} /></Stage>
  <T lines={["ยาบางเม็ด", "ห้ามบด!"]} t={9} y={230} max={215} accent={AMBER} /></>;

export const SCENES: Record<string, Scene> = { hook: Hook, slow: Slow, burst: Burst, curve: CurveScene, shield: Shield, names: Names, ask: Ask };
