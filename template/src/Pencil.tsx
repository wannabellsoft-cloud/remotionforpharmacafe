import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";

const SIZE = 620;
/** A yellow pencil in real 3D (three.js, no model file). Its tip is always at (x, y) px of the frame. */
export const Pencil: React.FC<{ x: number; y: number; color: string; roll?: number; lean?: number; tilt?: number; scale?: number; opacity?: number }> = ({ x, y, color, roll = 0, lean = 0.62, tilt = 0.5, scale = 1, opacity = 1 }) => {
  const m = useMemo(() => {
    const std = (c: string, r = 0.4, me = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: me, flatShading: true });
    return { body: std(color, 0.35), dark: std("#2a2c33", 0.5), wood: std("#ecc99a", 0.8), metal: std("#c9ced6", 0.25, 0.7), rubber: std("#e8808f", 0.8) };
  }, [color]);
  if (opacity <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x - SIZE / 2, top: y - SIZE / 2, width: SIZE, height: SIZE, opacity, scale: String(scale), filter: "drop-shadow(-16px 22px 12px rgba(30,35,50,.28))" }}>
      <ThreeCanvas width={SIZE} height={SIZE} orthographic camera={{ position: [0, 0, 100], zoom: 62, near: 0.1, far: 300 }} style={{ background: "transparent" }}>
        <ambientLight intensity={1.5} />
        <directionalLight position={[-4, 6, 8]} intensity={2.6} />
        <directionalLight position={[6, -2, 4]} intensity={0.7} color="#ffe9b0" />
        <group rotation={[tilt, 0, -lean]}>
          <group rotation={[0, roll, 0]}>
            <mesh position={[0, 0.13, 0]} rotation={[Math.PI, 0, 0]} material={m.dark}><coneGeometry args={[0.08, 0.26, 6]} /></mesh>
            <mesh position={[0, 0.5, 0]} material={m.wood}><cylinderGeometry args={[0.27, 0.075, 0.56, 6]} /></mesh>
            <mesh position={[0, 2.38, 0]} material={m.body}><cylinderGeometry args={[0.27, 0.27, 3.2, 6]} /></mesh>
            <mesh position={[0, 4.14, 0]} material={m.metal}><cylinderGeometry args={[0.28, 0.28, 0.34, 18]} /></mesh>
            <mesh position={[0, 4.46, 0]} material={m.rubber}><cylinderGeometry args={[0.25, 0.27, 0.34, 18]} /></mesh>
          </group>
        </group>
      </ThreeCanvas>
    </div>
  );
};
