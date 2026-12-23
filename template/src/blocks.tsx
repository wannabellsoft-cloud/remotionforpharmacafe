/** Building blocks for scenes the AI designs itself (src/scenes.tsx). Everything is a function of time: no CSS animation. */
import React, { useMemo } from "react";
import { Img, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { BODY } from "./fonts";
import { fit, inOut, prog, words } from "./kit";
import type { Beat, Project } from "./types";

/** t = seconds since this beat started, len = its length */
export type SceneProps = { p: Project; b: Beat; t: number; len: number };
export type Scene = React.FC<SceneProps>;
/** repeatable "random" number 0…1 */
export const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

const Env = () => {
  const { gl, scene } = useThree();
  useMemo(() => { const g = new THREE.PMREMGenerator(gl); scene.environment = g.fromScene(new RoomEnvironment(), 0.04).texture; }, [gl, scene]);
  return null;
};
/** Full-frame 3D stage. The view is about 5.6 units wide and 10 high at z = 0. */
export const Stage: React.FC<{ children: React.ReactNode; light?: string }> = ({ children, light = "#fff" }) => (
  <div style={{ position: "absolute", inset: 0 }}>
    <ThreeCanvas width={1080} height={1920} camera={{ position: [0, 0, 16], fov: 34.7 }} style={{ background: "transparent" }}>
      <Env /><directionalLight position={[-5, 8, 9]} intensity={2.2} color={light} /><directionalLight position={[6, -3, 5]} intensity={0.5} />
      {children}
    </ThreeCanvas>
  </div>
);
type M = { position?: [number, number, number]; rotation?: [number, number, number]; scale?: number };
const lathe = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 64);
/** A round tablet, radius 1 */
export const Tablet: React.FC<M & { color: string; opacity?: number; thick?: number }> = ({ color, opacity = 1, thick = 0.36, ...m }) => {
  const g = useMemo(() => { const a: [number, number][] = [], dome = (r: number) => thick + 0.1 * (1 - (r / 0.84) ** 2); for (let i = 0; i <= 10; i++) a.push([0.084 * i, -dome(0.084 * i)]); for (let i = 0; i <= 12; i++) { const k = -Math.PI / 2 + (Math.PI * i) / 12; a.push([0.84 + 0.16 * Math.cos(k), Math.sin(k) * thick]); } for (let i = 10; i >= 0; i--) a.push([0.084 * i, dome(0.084 * i)]); return lathe(a); }, [thick]);
  return <group {...m}><mesh geometry={g}><meshPhysicalMaterial color={color} roughness={0.42} clearcoat={0.5} transparent={opacity < 1} opacity={opacity} side={THREE.DoubleSide} depthWrite={opacity >= 1} /></mesh></group>;
};
/** A two-part capsule, 3.4 long and 1.3 wide. open = distance between the halves. */
export const Capsule: React.FC<M & { a: string; b: string; open?: number; glass?: number }> = ({ a, b, open = 0, glass = 1, ...m }) => {
  const g = useMemo(() => { const q: [number, number][] = []; for (let i = 0; i <= 16; i++) { const k = (Math.PI / 2) * (i / 16); q.push([0.65 * Math.sin(k), -1.05 - 0.65 * Math.cos(k)]); } q.push([0.65, 0.05]); return lathe(q); }, []);
  const mat = (c: string) => <meshPhysicalMaterial color={c} roughness={0.12} clearcoat={1} transparent={glass < 1} opacity={glass} side={THREE.DoubleSide} depthWrite={glass >= 1} />;
  return <group {...m}><mesh geometry={g} position={[0, -open / 2, 0]}>{mat(a)}</mesh><mesh geometry={g} scale={[1.03, 1, 1.03]} rotation={[0, 0, Math.PI]} position={[0, open / 2, 0]}>{mat(b)}</mesh></group>;
};
/** Many small balls: at(i) gives the place and size of each one */
export const Beads: React.FC<{ n: number; color: string; at: (i: number) => [number, number, number, number] }> = ({ n, color, at }) =>
  <>{Array.from({ length: n }, (_, i) => { const [x, y, z, r] = at(i); return r <= 0 ? null : <mesh key={i} position={[x, y, z]} scale={r}><sphereGeometry args={[1, 16, 12]} /><meshStandardMaterial color={color} roughness={0.35} /></mesh>; })}</>;

/** Big headline that always fits; words arrive one after another from `at` */
export const Title: React.FC<{ lines: string[]; t: number; at?: number; y: number; font: string; weight?: number; max?: number; color: string; accent?: string; step?: number }> = ({ lines, t, at = 0, y, font, weight = 700, max = 150, color, accent, step = 0.09 }) => {
  const size = fit(lines, font, weight, max, 920); let k = 0;
  return <div style={{ position: "absolute", left: 80, top: y, width: 920 }}>{lines.map((l, i) => <div data-fit key={i} style={{ width: "max-content", fontFamily: font, fontWeight: weight, fontSize: size, lineHeight: 1.32, whiteSpace: "nowrap", color: accent && i === lines.length - 1 ? accent : color }}>{words(l).map((w, j) => { const q = prog(t, at + k * step, at + k++ * step + 0.35); return <span key={j} style={{ display: "inline-block", whiteSpace: "pre", opacity: q, translate: `0 ${(1 - q) * 34}px` }}>{w}</span>; })}</div>)}</div>;
};
/** A curve drawn from left to right; f maps 0…1 to 0…1 */
export const Curve: React.FC<{ f: (x: number) => number; p: number; x: number; y: number; w: number; h: number; color: string; width?: number }> = ({ f, p, x, y, w, h, color, width = 12 }) => {
  const n = Math.round(120 * p); if (n < 1) return null;
  const pt = (i: number) => `${x + (w * i) / 120} ${y + h - h * f(i / 120)}`, [cx, cy] = pt(n).split(" ");
  return <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}><path d={`M ${Array.from({ length: n + 1 }, (_, i) => pt(i)).join(" L ")}`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" /><circle cx={cx} cy={cy} r={width * 1.5} fill={color} /></svg>;
};
/** The person's own footage inside a designed scene (needs scripts/prepare.mjs) */
export const FootageFrame: React.FC<{ p: Project; x: number; y: number; w: number; h: number; radius?: number; cx?: number; cy?: number; zoom?: number }> = ({ p, x, y, w, h, radius = 28, cx = 0.5, cy = 0.47, zoom = 1 }) => {
  const f = Math.min(Math.floor(p.footageEnd * 30) - 1, useCurrentFrame()), vw = w * zoom, vh = (vw * p.video!.height) / p.video!.width;
  return <div style={{ position: "absolute", left: x, top: y, width: w, height: h, overflow: "hidden", borderRadius: radius }}><Img src={staticFile(`frames/${String(f).padStart(5, "0")}.jpg`)} style={{ position: "absolute", width: vw, height: vh, left: Math.min(0, Math.max(w - vw, w / 2 - cx * vw)), top: Math.min(0, Math.max(h - vh, h / 2 - cy * vh)) }} />{p.credit && <div style={{ position: "absolute", left: 16, bottom: 16, fontFamily: BODY, fontWeight: 600, fontSize: 26, color: "#fff", background: "rgba(20,24,34,.62)", borderRadius: 8, padding: "4px 14px" }}>{p.credit}</div>}</div>;
};
export { inOut, prog };
