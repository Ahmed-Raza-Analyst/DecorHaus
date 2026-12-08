"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls, RoundedBox, SoftShadows } from "@react-three/drei";
import * as THREE from "three";
import {
  CATALOGUE_BY_ID,
  STYLE_PRESETS,
  footprint,
  type DesignConfig,
  type FurniturePlacement,
} from "@/lib/designer/catalogue";

export type ViewMode = "3d" | "top" | "walk" | "photo";
export type SceneViewMode = Exclude<ViewMode, "photo">;

type Props = {
  config: DesignConfig;
  selectedId: string | null;
  view: SceneViewMode;
  onSelect: (id: string | null) => void;
  onReady?: () => void;
  onMove: (id: string, x: number, z: number) => void;
  clampPoint: (id: string, x: number, z: number) => { x: number; z: number };
  isValid: (id: string, x: number, z: number) => boolean;
};

const FLOOR_COLOURS: Record<string, string> = {
  wood: "#C9A66B",
  marble: "#E7E3DA",
  terrazzo: "#DDE2F0",
  tiles: "#C7CEDA",
  carpet: "#B9A58C",
};

function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D, size: number) => void, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  draw(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function floorTexture(floor: string, width: number, length: number) {
  const repeatX = Math.max(1, width / 5);
  const repeatY = Math.max(1, length / 5);
  return canvasTexture(512, (ctx, size) => {
    if (floor === "wood") {
      ctx.fillStyle = "#C9A66B";
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 64) {
        ctx.fillStyle = y % 128 === 0 ? "#C39C60" : "#D0AE74";
        ctx.fillRect(0, y, size, 62);
        ctx.strokeStyle = "rgba(90, 58, 32, 0.25)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y + 63);
        ctx.lineTo(size, y + 63);
        ctx.stroke();
        for (let i = 0; i < 8; i += 1) {
          ctx.strokeStyle = `rgba(112, 72, 38, ${0.05 + Math.random() * 0.08})`;
          ctx.beginPath();
          const gy = y + 8 + Math.random() * 46;
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(size * 0.3, gy + 4, size * 0.7, gy - 4, size, gy + 2);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      for (let x = 0; x < size; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, size);
        ctx.stroke();
      }
    } else if (floor === "marble") {
      ctx.fillStyle = "#EDE9E1";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 22; i += 1) {
        ctx.strokeStyle = `rgba(140, 146, 150, ${0.08 + Math.random() * 0.16})`;
        ctx.lineWidth = 1 + Math.random() * 2.5;
        ctx.beginPath();
        let x = Math.random() * size;
        let y = Math.random() * size;
        ctx.moveTo(x, y);
        for (let j = 0; j < 5; j += 1) {
          x += (Math.random() - 0.5) * 90;
          y += (Math.random() - 0.5) * 90;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else if (floor === "terrazzo") {
      ctx.fillStyle = "#E4E8F0";
      ctx.fillRect(0, 0, size, size);
      const colours = ["#C7CEDA", "#B7C3D9", "#E8D9C3", "#9AA9C4", "#D9C7C0"];
      for (let i = 0; i < 420; i += 1) {
        ctx.fillStyle = colours[i % colours.length];
        ctx.beginPath();
        ctx.arc(Math.random() * size, Math.random() * size, 1 + Math.random() * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (floor === "tiles") {
      ctx.fillStyle = "#D8DCE5";
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = "#B8BFCC";
      ctx.lineWidth = 5;
      for (let i = 0; i <= size; i += 128) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, size);
        ctx.moveTo(0, i);
        ctx.lineTo(size, i);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = "#B9A58C";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 9000; i += 1) {
        ctx.fillStyle = `rgba(${80 + Math.random() * 50}, ${62 + Math.random() * 40}, ${42 + Math.random() * 30}, 0.18)`;
        ctx.fillRect(Math.random() * size, Math.random() * size, 1.5, 1.5);
      }
    }
  }, repeatX, repeatY);
}

function wallTexture(colour: string) {
  return canvasTexture(256, (ctx, size) => {
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2400; i += 1) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`;
      ctx.fillRect(Math.random() * size, Math.random() * size, 1.5, 1.5);
    }
    for (let i = 0; i < 700; i += 1) {
      ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.018})`;
      ctx.fillRect(Math.random() * size, Math.random() * size, 1, 1);
    }
  }, 2, 2);
}

function rugTexture(colour: string) {
  return canvasTexture(256, (ctx, size) => {
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1;
    for (let i = 0; i < size; i += 5) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(0,0,0,0.08)";
    for (let i = 0; i < size; i += 5) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, size - 16, size - 16);
  }, 2, 2);
}

function windowTexture() {
  return canvasTexture(256, (ctx, size) => {
    const sky = ctx.createLinearGradient(0, 0, 0, size);
    sky.addColorStop(0, "#BFE3F2");
    sky.addColorStop(0.55, "#E7F4FA");
    sky.addColorStop(1, "#F8FBF4");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, size, size);
    ctx.filter = "blur(10px)";
    const greens = ["#6E9B6A", "#4F7F5A", "#8AAE7A", "#3F6B4B"];
    for (let i = 0; i < 26; i += 1) {
      ctx.fillStyle = greens[i % greens.length];
      ctx.beginPath();
      ctx.arc(Math.random() * size, size * 0.58 + Math.random() * size * 0.5, 18 + Math.random() * 38, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.filter = "none";
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(0, 0, size, size * 0.12);
  });
}

function artTexture(variant: number) {
  return canvasTexture(256, (ctx, size) => {
    ctx.fillStyle = "#F4EFE4";
    ctx.fillRect(0, 0, size, size);
    const greens = ["#2E6B57", "#3C8069", "#1F4F43", "#4F927A"];
    ctx.translate(size / 2, size / 2);
    for (let i = 0; i < 9; i += 1) {
      ctx.save();
      ctx.rotate((i / 9) * Math.PI * 2 + variant * 0.4);
      ctx.fillStyle = greens[i % greens.length];
      ctx.beginPath();
      ctx.ellipse(0, -58, 13 + (i % 3) * 4, 52, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -105);
      ctx.lineTo(0, -12);
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = "rgba(60, 70, 55, 0.35)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 120);
    ctx.lineTo(0, -10);
    ctx.stroke();
  });
}

function paletteFor(config: DesignConfig) {
  const preset = STYLE_PRESETS.find((item) => item.slug === config.style.preset) ?? STYLE_PRESETS[0];
  return {
    wall: config.style.wallColor,
    floor: FLOOR_COLOURS[config.style.floor] ?? preset.floor,
    upholstery: preset.upholstery,
    accent: preset.accent,
    wood: "#8C5A3B",
    metal: "#3B3B3B",
    white: "#F7F4EC",
    plant: "#2E6B57",
    rug: "#D8C7A8",
  };
}

function KashiDado({ width, z, height = 3.2 }: { width: number; z: number; height?: number }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#1F4FA8";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#27A9B8";
    ctx.lineWidth = 5;
    for (let x = 0; x <= 256; x += 64) {
      for (let y = 0; y <= 256; y += 64) {
        ctx.beginPath();
        ctx.moveTo(x + 32, y + 6);
        ctx.lineTo(x + 44, y + 20);
        ctx.lineTo(x + 58, y + 32);
        ctx.lineTo(x + 44, y + 44);
        ctx.lineTo(x + 32, y + 58);
        ctx.lineTo(x + 20, y + 44);
        ctx.lineTo(x + 6, y + 32);
        ctx.lineTo(x + 20, y + 20);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + 32, y + 32, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#E2533F";
        ctx.fill();
      }
    }
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(Math.max(2, width / 2.2), 2);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [width]);

  if (!texture) return null;
  return (
    <mesh position={[0, height / 2, z]} receiveShadow>
      <planeGeometry args={[width - 0.2, height]} />
      <meshStandardMaterial map={texture} roughness={0.55} />
    </mesh>
  );
}

function WallPanel({ width, height, z, colour, map }: { width: number; height: number; z: number; colour: string; map?: THREE.Texture | null }) {
  return (
    <mesh position={[0, height / 2, z]} receiveShadow>
      <boxGeometry args={[width, height, 0.16]} />
      <meshStandardMaterial color={map ? "#ffffff" : colour} map={map ?? undefined} roughness={0.94} />
    </mesh>
  );
}

function ArtFrame({
  position,
  width,
  height,
  variant,
}: {
  position: [number, number, number];
  width: number;
  height: number;
  variant: number;
}) {
  const texture = useMemo(() => artTexture(variant), [variant]);
  useEffect(() => () => texture?.dispose(), [texture]);
  return (
    <group position={position}>
      <mesh castShadow>
        <boxGeometry args={[width + 0.18, height + 0.18, 0.1]} />
        <meshStandardMaterial color="#6B4A2F" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0, 0.06]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={texture ?? undefined} color={texture ? "#ffffff" : "#F4EFE4"} roughness={0.92} />
      </mesh>
    </group>
  );
}

function SlatPanel({ width, height, z, colour }: { width: number; height: number; z: number; colour: string }) {
  const slats = Math.max(8, Math.floor(width / 0.42));
  return (
    <group position={[0, 0, z]}>
      <mesh position={[0, height / 2, -0.03]} receiveShadow>
        <boxGeometry args={[width, height, 0.1]} />
        <meshStandardMaterial color="#9A7048" roughness={0.8} />
      </mesh>
      {Array.from({ length: slats }, (_, index) => {
        const x = -width / 2 + (index + 0.5) * (width / slats);
        return (
          <mesh key={index} position={[x, height / 2, 0.04]} castShadow receiveShadow>
            <boxGeometry args={[width / slats - 0.07, height, 0.08]} />
            <meshStandardMaterial color={colour} roughness={0.62} />
          </mesh>
        );
      })}
      <mesh position={[0, height + 0.04, 0.02]}>
        <boxGeometry args={[width, 0.1, 0.14]} />
        <meshStandardMaterial color={colour} roughness={0.55} />
      </mesh>
    </group>
  );
}

function OpeningFrame({
  opening,
  roomWidth,
  roomLength,
  roomHeight,
}: {
  opening: DesignConfig["openings"][number];
  roomWidth: number;
  roomLength: number;
  roomHeight: number;
}) {
  const isNorthSouth = opening.wall === "north" || opening.wall === "south";
  const wallZ = opening.wall === "north" ? -roomLength / 2 + 0.1 : roomLength / 2 - 0.1;
  const wallX = opening.wall === "west" ? -roomWidth / 2 + 0.1 : roomWidth / 2 - 0.1;
  const rotation = opening.wall === "south" ? Math.PI : opening.wall === "west" ? Math.PI / 2 : opening.wall === "east" ? -Math.PI / 2 : 0;
  const sill = opening.kind === "window" ? 2.4 : 0.6;
  const position: [number, number, number] = isNorthSouth
    ? [opening.offset, opening.height / 2 + sill, wallZ]
    : [wallX, opening.height / 2 + sill, opening.offset];
  const width = Math.min(opening.width, roomWidth - 0.6);
  const height = Math.min(opening.height, roomHeight - 1.4);
  const bar = 0.12;
  const windowMap = useMemo(() => (opening.kind === "window" ? windowTexture() : null), [opening.kind]);
  useEffect(() => () => windowMap?.dispose(), [windowMap]);

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          map={windowMap ?? undefined}
          color={opening.kind === "door" ? "#8C5A3B" : windowMap ? "#ffffff" : "#BFE2EF"}
          emissive={opening.kind === "window" ? "#E8F7FF" : "#000000"}
          emissiveIntensity={opening.kind === "window" ? 0.28 : 0}
          roughness={opening.kind === "door" ? 0.7 : 0.08}
          metalness={opening.kind === "window" ? 0.02 : 0}
          transparent={opening.kind === "window"}
          opacity={opening.kind === "window" ? 0.92 : 1}
        />
      </mesh>
      {opening.kind === "window" ? (
        <>
          <RoundedBox args={[0.62, height + sill + 0.5, 0.18]} radius={0.08} smoothness={3} position={[-width / 2 - 0.38, -sill / 2 + 0.2, 0.14]} castShadow>
            <meshStandardMaterial color="#F2EBDD" roughness={1} />
          </RoundedBox>
          <RoundedBox args={[0.62, height + sill + 0.5, 0.18]} radius={0.08} smoothness={3} position={[width / 2 + 0.38, -sill / 2 + 0.2, 0.14]} castShadow>
            <meshStandardMaterial color="#F2EBDD" roughness={1} />
          </RoundedBox>
          <mesh position={[0, height / 2 + 0.42, 0.14]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.045, 0.045, width + 1.5, 10]} />
            <meshStandardMaterial color="#7B5B3B" metalness={0.35} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.03]}>
            <boxGeometry args={[width + bar * 2, bar, 0.1]} />
            <meshStandardMaterial color="#F7F4EC" />
          </mesh>
          <mesh position={[0, 0, 0.03]}>
            <boxGeometry args={[bar, height, 0.1]} />
            <meshStandardMaterial color="#F7F4EC" />
          </mesh>
          <mesh position={[0, height / 2, 0.03]}>
            <boxGeometry args={[width + bar * 2, bar, 0.12]} />
            <meshStandardMaterial color="#F7F4EC" />
          </mesh>
          <mesh position={[0, -height / 2, 0.03]}>
            <boxGeometry args={[width + bar * 2, bar, 0.12]} />
            <meshStandardMaterial color="#F7F4EC" />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[-width / 2, 0, 0.04]}>
            <boxGeometry args={[bar, height + 0.2, 0.14]} />
            <meshStandardMaterial color="#5B3B28" />
          </mesh>
          <mesh position={[width / 2, 0, 0.04]}>
            <boxGeometry args={[bar, height + 0.2, 0.14]} />
            <meshStandardMaterial color="#5B3B28" />
          </mesh>
          <mesh position={[0, height / 2, 0.04]}>
            <boxGeometry args={[width + bar, bar, 0.14]} />
            <meshStandardMaterial color="#5B3B28" />
          </mesh>
        </>
      )}
    </group>
  );
}

function Table({ w, d, h, colour }: { w: number; d: number; h: number; colour: string }) {
  return (
    <group>
      <RoundedBox args={[w, 0.16, d]} radius={0.06} smoothness={3} position={[0, h - 0.08, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={colour} roughness={0.45} />
      </RoundedBox>
      {[
        [-w / 2 + 0.3, -d / 2 + 0.3],
        [w / 2 - 0.3, -d / 2 + 0.3],
        [-w / 2 + 0.3, d / 2 - 0.3],
        [w / 2 - 0.3, d / 2 - 0.3],
      ].map(([x, z], index) => (
        <mesh key={index} position={[x, (h - 0.16) / 2, z]} castShadow>
          <cylinderGeometry args={[0.07, 0.05, h - 0.16, 10]} />
          <meshStandardMaterial color={colour} roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}

function Rug({ w, d, colour }: { w: number; d: number; colour: string }) {
  const map = useMemo(() => rugTexture(colour), [colour]);
  useEffect(() => () => map?.dispose(), [map]);
  return (
    <group>
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[w, 0.06, d]} />
        <meshStandardMaterial map={map ?? undefined} color={map ? "#ffffff" : colour} roughness={1} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0, 0.04, side * (d / 2 + 0.08)]} receiveShadow>
          <boxGeometry args={[w * 0.96, 0.02, 0.16]} />
          <meshStandardMaterial color="#EDE3D2" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Plant({ size, colour }: { size: number; colour: string }) {
  const leaves = [
    { y: 1.15, r: 0.2, s: 1.0, rot: 0.1 },
    { y: 1.35, r: 1.1, s: 0.9, rot: 0.6 },
    { y: 1.55, r: 2.0, s: 1.1, rot: -0.3 },
    { y: 1.8, r: 2.8, s: 0.85, rot: 0.5 },
    { y: 2.05, r: 3.6, s: 1.0, rot: -0.5 },
    { y: 2.25, r: 4.4, s: 0.8, rot: 0.2 },
    { y: 2.4, r: 5.2, s: 0.9, rot: -0.1 },
  ];
  return (
    <group>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[size * 0.3, size * 0.24, 0.84, 20]} />
        <meshStandardMaterial color="#C9A88A" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.83, 0]}>
        <cylinderGeometry args={[size * 0.27, size * 0.27, 0.04, 20]} />
        <meshStandardMaterial color="#4A382B" roughness={1} />
      </mesh>
      {leaves.map((leaf, index) => (
        <group key={index} position={[0, leaf.y, 0]} rotation={[0, leaf.r, leaf.rot]}>
          <mesh position={[0, 0.45 * leaf.s, 0]} rotation={[0.55, 0, 0]} scale={[size * 0.16 * leaf.s, size * 0.02, size * 0.62 * leaf.s]} castShadow>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color={index % 2 ? "#3C8069" : colour} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.22 * leaf.s, 0]} rotation={[0.2, 0, 0]}>
            <cylinderGeometry args={[0.025, 0.035, 0.5 * leaf.s, 6]} />
            <meshStandardMaterial color="#3C6B4A" roughness={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function SofaModel({ w, d, colour, accent, white }: { w: number; d: number; colour: string; accent: string; white: string }) {
  const leg = 0.32;
  return (
    <group>
      {[
        [-w / 2 + 0.35, -d / 2 + 0.35],
        [w / 2 - 0.35, -d / 2 + 0.35],
        [-w / 2 + 0.35, d / 2 - 0.35],
        [w / 2 - 0.35, d / 2 - 0.35],
      ].map(([x, z], index) => (
        <mesh key={index} position={[x, leg / 2, z]} castShadow>
          <cylinderGeometry args={[0.08, 0.06, leg, 8]} />
          <meshStandardMaterial color="#6B4A2F" roughness={0.55} />
        </mesh>
      ))}
      <RoundedBox args={[w, 0.42, d]} radius={0.12} smoothness={4} position={[0, leg + 0.2, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={colour} roughness={0.94} />
      </RoundedBox>
      <RoundedBox args={[w * 0.92, 0.26, d * 0.78]} radius={0.1} smoothness={4} position={[0, leg + 0.52, 0.08]} castShadow receiveShadow>
        <meshStandardMaterial color={colour} roughness={0.96} />
      </RoundedBox>
      {[-1, 1].map((side) => (
        <RoundedBox key={side} args={[w / 2 - 0.18, 0.22, d * 0.7]} radius={0.09} smoothness={4} position={[side * (w / 4 - 0.02), leg + 0.74, 0.1]} castShadow receiveShadow>
          <meshStandardMaterial color={colour} roughness={0.98} />
        </RoundedBox>
      ))}
      <RoundedBox args={[w, 0.95, 0.34]} radius={0.12} smoothness={4} position={[0, leg + 1.02, -d / 2 + 0.2]} castShadow receiveShadow>
        <meshStandardMaterial color={colour} roughness={0.94} />
      </RoundedBox>
      {[-1, 1].map((side) => (
        <RoundedBox key={side} args={[0.34, 1.15, d]} radius={0.12} smoothness={4} position={[side * (w / 2 - 0.17), leg + 0.7, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={colour} roughness={0.94} />
        </RoundedBox>
      ))}
      {[-1, 1].map((side) => (
        <RoundedBox key={side} args={[0.76, 0.76, 0.18]} radius={0.12} smoothness={4} position={[side * (w / 4 - 0.05), leg + 1.12, -d / 2 + 0.5]} rotation={[0.12, side * 0.08, side * 0.08]} castShadow>
          <meshStandardMaterial color={accent} roughness={0.98} />
        </RoundedBox>
      ))}
      <RoundedBox args={[w * 0.38, 0.06, d * 0.46]} radius={0.03} smoothness={3} position={[w * 0.22, leg + 0.9, 0.12]} rotation={[0.02, 0.06, 0]} castShadow>
        <meshStandardMaterial color={white} roughness={1} />
      </RoundedBox>
    </group>
  );
}

function BedModel({ w, d, colour, accent, white }: { w: number; d: number; colour: string; accent: string; white: string }) {
  return (
    <group>
      <RoundedBox args={[w, 0.55, d]} radius={0.08} smoothness={3} position={[0, 0.42, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#7B5B3B" roughness={0.55} />
      </RoundedBox>
      <RoundedBox args={[w - 0.18, 0.52, d - 0.2]} radius={0.12} smoothness={4} position={[0, 0.92, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={white} roughness={0.96} />
      </RoundedBox>
      <RoundedBox args={[w - 0.1, 0.24, d * 0.7]} radius={0.1} smoothness={4} position={[0, 1.2, d * 0.08]} castShadow>
        <meshStandardMaterial color={accent} roughness={0.98} />
      </RoundedBox>
      <RoundedBox args={[w, 2.25, 0.3]} radius={0.1} smoothness={4} position={[0, 1.35, -d / 2 + 0.16]} castShadow>
        <meshStandardMaterial color={accent} roughness={0.96} />
      </RoundedBox>
      {[-1, 1].map((side) => (
        <RoundedBox key={side} args={[w / 2 - 0.3, 0.28, 1.0]} radius={0.12} smoothness={4} position={[side * (w / 4 - 0.05), 1.32, -d / 2 + 0.78]} rotation={[-0.12, side * 0.06, side * 0.04]} castShadow>
          <meshStandardMaterial color={white} roughness={0.98} />
        </RoundedBox>
      ))}
      <RoundedBox args={[w * 0.92, 0.08, d * 0.36]} radius={0.04} smoothness={3} position={[0, 1.33, d * 0.28]} castShadow>
        <meshStandardMaterial color={colour} roughness={1} />
      </RoundedBox>
    </group>
  );
}

function ChairModel({ w, d, colour, accent }: { w: number; d: number; colour: string; accent: string }) {
  return (
    <group>
      {[
        [-w / 2 + 0.15, -d / 2 + 0.15],
        [w / 2 - 0.15, -d / 2 + 0.15],
        [-w / 2 + 0.15, d / 2 - 0.15],
        [w / 2 - 0.15, d / 2 - 0.15],
      ].map(([x, z], index) => (
        <mesh key={index} position={[x, 0.45, z]} castShadow>
          <cylinderGeometry args={[0.05, 0.04, 0.9, 8]} />
          <meshStandardMaterial color="#6B4A2F" roughness={0.6} />
        </mesh>
      ))}
      <RoundedBox args={[w, 0.18, d]} radius={0.06} smoothness={3} position={[0, 0.92, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={colour} roughness={0.9} />
      </RoundedBox>
      <RoundedBox args={[w, 1.0, 0.16]} radius={0.08} smoothness={4} position={[0, 1.5, -d / 2 + 0.08]} rotation={[-0.12, 0, 0]} castShadow>
        <meshStandardMaterial color={colour} roughness={0.9} />
      </RoundedBox>
      <RoundedBox args={[w - 0.12, 0.1, d - 0.12]} radius={0.05} smoothness={3} position={[0, 1.02, 0.02]} castShadow>
        <meshStandardMaterial color={accent} roughness={1} />
      </RoundedBox>
    </group>
  );
}

function FurnitureModel({ item, config }: { item: FurniturePlacement; config: DesignConfig }) {
  const def = CATALOGUE_BY_ID[item.catalogueId];
  const palette = paletteFor(config);
  if (!def) return null;

  const w = def.width * item.scale;
  const d = def.depth * item.scale;
  const h = def.height * item.scale;
  const colour =
    def.colour === "upholstery"
      ? palette.upholstery
      : def.colour === "accent"
        ? palette.accent
        : def.colour === "plant"
          ? palette.plant
          : def.colour === "metal"
            ? palette.metal
            : def.colour === "white"
              ? palette.white
              : def.colour === "screen"
                ? "#141A33"
                : palette.wood;

  switch (def.kind) {
    case "sofa":
    case "armchair":
      return <SofaModel w={w} d={d} colour={colour} accent={palette.accent} white={palette.white} />;
    case "bed":
      return <BedModel w={w} d={d} colour={palette.wood} accent={palette.accent} white={palette.white} />;
    case "wardrobe":
      return (
        <group>
          <RoundedBox args={[w, h, d]} radius={0.04} smoothness={3} position={[0, h / 2, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={colour} roughness={0.52} />
          </RoundedBox>
          {[-1, 0, 1].map((slot) => (
            <RoundedBox key={slot} args={[w / 3 - 0.08, h - 0.2, 0.06]} radius={0.03} smoothness={3} position={[slot * (w / 3), h / 2, d / 2 + 0.02]} castShadow>
              <meshStandardMaterial color={colour} roughness={0.48} />
            </RoundedBox>
          ))}
          {[-0.5, 0.5].map((slot) => (
            <mesh key={slot} position={[slot * (w / 3), h / 2, d / 2 + 0.08]} castShadow>
              <boxGeometry args={[0.06, 0.62, 0.06]} />
              <meshStandardMaterial color="#C9A05B" metalness={0.65} roughness={0.28} />
            </mesh>
          ))}
        </group>
      );
    case "bookshelf":
      return (
        <group>
          <RoundedBox args={[w, h, d]} radius={0.04} smoothness={3} position={[0, h / 2, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={colour} roughness={0.62} />
          </RoundedBox>
          {[0.18, 0.42, 0.66, 0.9].map((ratio) => (
            <mesh key={ratio} position={[0, h * ratio, d / 2 + 0.02]} castShadow>
              <boxGeometry args={[w - 0.18, 0.08, 0.16]} />
              <meshStandardMaterial color="#5B3B28" roughness={0.6} />
            </mesh>
          ))}
          {[
            { x: -w * 0.28, y: 0.3, c: "#8C3B2E" },
            { x: -w * 0.1, y: 0.3, c: "#1F4FA8" },
            { x: w * 0.12, y: 0.3, c: "#D9A05B" },
            { x: w * 0.28, y: 0.3, c: "#2E6B57" },
            { x: -w * 0.2, y: 0.54, c: "#E2533F" },
            { x: w * 0.02, y: 0.54, c: "#3B3B3B" },
            { x: w * 0.22, y: 0.54, c: "#B5653A" },
            { x: -w * 0.12, y: 0.78, c: "#27A9B8" },
            { x: w * 0.18, y: 0.78, c: "#8C5A3B" },
          ].map((book, index) => (
            <mesh key={index} position={[book.x, h * book.y, d / 2 + 0.1]} rotation={[0, 0, index % 3 === 0 ? 0.08 : 0]} castShadow>
              <boxGeometry args={[w * 0.09, h * 0.16, 0.3]} />
              <meshStandardMaterial color={book.c} roughness={0.8} />
            </mesh>
          ))}
        </group>
      );
    case "coffee-table":
      return (
        <group>
          <Table w={w} d={d} h={h} colour={colour} />
          <mesh position={[-w * 0.18, h + 0.07, 0.1]} rotation={[0, 0.12, 0]} castShadow>
            <boxGeometry args={[w * 0.34, 0.08, d * 0.42]} />
            <meshStandardMaterial color="#8C3B2E" roughness={0.8} />
          </mesh>
          <mesh position={[-w * 0.18, h + 0.14, 0.1]} rotation={[0, 0.12, 0]} castShadow>
            <boxGeometry args={[w * 0.3, 0.06, d * 0.38]} />
            <meshStandardMaterial color="#E9D8A6" roughness={0.8} />
          </mesh>
          <mesh position={[w * 0.22, h + 0.06, -0.05]} castShadow>
            <cylinderGeometry args={[0.28, 0.28, 0.05, 20]} />
            <meshStandardMaterial color="#C9A05B" metalness={0.25} roughness={0.45} />
          </mesh>
          <mesh position={[w * 0.22, h + 0.23, -0.05]} castShadow>
            <cylinderGeometry args={[0.11, 0.08, 0.34, 14]} />
            <meshStandardMaterial color="#F2E8D5" roughness={0.7} />
          </mesh>
          <mesh position={[w * 0.22, h + 0.52, -0.05]} castShadow>
            <sphereGeometry args={[0.13, 10, 8]} />
            <meshStandardMaterial color="#2E6B57" roughness={0.9} />
          </mesh>
        </group>
      );
    case "desk":
      return (
        <group>
          <Table w={w} d={d} h={h} colour={colour} />
          <mesh position={[0, h + 0.75, -d / 2 + 0.32]} castShadow>
            <boxGeometry args={[w * 0.58, 0.9, 0.08]} />
            <meshStandardMaterial color="#141A33" roughness={0.3} metalness={0.25} />
          </mesh>
          <mesh position={[0, h + 0.75, -d / 2 + 0.28]}>
            <planeGeometry args={[w * 0.53, 0.8]} />
            <meshStandardMaterial color="#1E2B4A" emissive="#0B1630" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0, h + 0.3, -d / 2 + 0.32]}>
            <boxGeometry args={[0.1, 0.35, 0.1]} />
            <meshStandardMaterial color="#3B3B3B" metalness={0.4} />
          </mesh>
          <mesh position={[0, h + 0.04, 0.2]}>
            <boxGeometry args={[w * 0.45, 0.04, 0.45]} />
            <meshStandardMaterial color="#2A2A2A" roughness={0.6} />
          </mesh>
          <mesh position={[w * 0.28, h + 0.12, 0.15]} castShadow>
            <cylinderGeometry args={[0.14, 0.12, 0.24, 14]} />
            <meshStandardMaterial color="#F7F4EC" roughness={0.5} />
          </mesh>
        </group>
      );
    case "tv-unit":
      return (
        <group>
          <RoundedBox args={[w, 1.15, d]} radius={0.06} smoothness={3} position={[0, 0.58, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={colour} roughness={0.5} />
          </RoundedBox>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * (w / 4), 0.58, d / 2 + 0.03]}>
              <boxGeometry args={[w / 2 - 0.18, 0.72, 0.04]} />
              <meshStandardMaterial color={palette.wood} roughness={0.55} />
            </mesh>
          ))}
          <mesh position={[0, 2.05, -d / 2 + 0.1]} castShadow>
            <boxGeometry args={[w * 0.82, 1.45, 0.1]} />
            <meshStandardMaterial color="#141A33" roughness={0.22} metalness={0.3} />
          </mesh>
          <mesh position={[0, 2.05, -d / 2 + 0.16]}>
            <planeGeometry args={[w * 0.77, 1.34]} />
            <meshStandardMaterial color="#18243D" emissive="#0B1630" emissiveIntensity={0.55} roughness={0.15} metalness={0.2} />
          </mesh>
          <mesh position={[0, 1.22, d / 2 + 0.02]}>
            <boxGeometry args={[w * 0.5, 0.1, 0.12]} />
            <meshStandardMaterial color="#2A2A2A" roughness={0.7} />
          </mesh>
        </group>
      );
    case "tv":
      return (
        <group position={[0, 3.9, 0]}>
          <mesh castShadow>
            <boxGeometry args={[w, h, 0.12]} />
            <meshStandardMaterial color="#141A33" roughness={0.2} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.07]}>
            <planeGeometry args={[w * 0.94, h * 0.9]} />
            <meshStandardMaterial color="#1E2B4A" emissive="#0B1630" emissiveIntensity={0.5} roughness={0.12} metalness={0.2} />
          </mesh>
        </group>
      );
    case "rug":
      return <Rug w={w} d={d} colour={palette.rug} />;
    case "plant":
      return <Plant size={w} colour={palette.plant} />;
    case "lamp":
      return (
        <group>
          <mesh position={[0, 0.06, 0]} castShadow>
            <cylinderGeometry args={[w * 0.3, w * 0.3, 0.12, 20]} />
            <meshStandardMaterial color="#3B3B3B" metalness={0.4} roughness={0.35} />
          </mesh>
          <mesh position={[0, h / 2, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.055, h, 12]} />
            <meshStandardMaterial color="#3B3B3B" metalness={0.55} roughness={0.3} />
          </mesh>
          <mesh position={[0, h - 0.32, 0]} castShadow>
            <cylinderGeometry args={[w * 0.36, w * 0.44, 0.62, 24, 1, true]} />
            <meshStandardMaterial color="#F2E8D5" side={THREE.DoubleSide} roughness={0.9} emissive="#FFF3D6" emissiveIntensity={0.25} />
          </mesh>
          <mesh position={[0, h - 0.55, 0]}>
            <sphereGeometry args={[0.13, 12, 10]} />
            <meshStandardMaterial color="#FFF3D6" emissive="#FFE2B8" emissiveIntensity={1.2} />
          </mesh>
          <pointLight position={[0, h - 0.5, 0]} intensity={config.style.mood === "evening" ? 5 : 1.2} color="#FFE2B8" distance={9} />
        </group>
      );
    case "pendant":
      return (
        <group position={[0, config.room.height, 0]}>
          <mesh position={[0, -1.2, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 2.2, 8]} />
            <meshStandardMaterial color="#2A2A2A" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0, -2.25, 0]} castShadow>
            <coneGeometry args={[w * 0.55, 0.85, 32, 1, true]} />
            <meshStandardMaterial color="#C9A05B" side={THREE.DoubleSide} metalness={0.35} roughness={0.35} />
          </mesh>
          <mesh position={[0, -2.58, 0]}>
            <sphereGeometry args={[0.14, 14, 10]} />
            <meshStandardMaterial color="#FFF3D6" emissive="#FFD9A0" emissiveIntensity={1.4} />
          </mesh>
          <pointLight position={[0, -2.7, 0]} intensity={config.style.mood === "evening" ? 8 : 2} color="#FFD9A0" distance={12} />
        </group>
      );
    case "counter":
      return (
        <group>
          <RoundedBox args={[w, 2.75, d]} radius={0.06} smoothness={3} position={[0, 1.4, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={colour} roughness={0.62} />
          </RoundedBox>
          <mesh position={[0, 2.84, 0]} castShadow receiveShadow>
            <boxGeometry args={[w + 0.35, 0.18, d + 0.35]} />
            <meshStandardMaterial color="#E9D8A6" roughness={0.35} metalness={0.05} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * (w / 4), 1.35, d / 2 + 0.03]}>
              <boxGeometry args={[w / 2 - 0.2, 2.2, 0.04]} />
              <meshStandardMaterial color={palette.wood} roughness={0.55} />
            </mesh>
          ))}
          <mesh position={[0, 0.18, d / 2 + 0.02]}>
            <boxGeometry args={[w - 0.2, 0.22, 0.06]} />
            <meshStandardMaterial color="#3B3B3B" roughness={0.8} />
          </mesh>
        </group>
      );
    case "mirror":
      return (
        <group>
          <RoundedBox args={[w, h, 0.12]} radius={0.06} smoothness={3} position={[0, h / 2, 0]} castShadow>
            <meshStandardMaterial color="#8C5A3B" roughness={0.45} />
          </RoundedBox>
          <mesh position={[0, h / 2, 0.08]}>
            <planeGeometry args={[w - 0.25, h - 0.25]} />
            <meshStandardMaterial color="#DCE8EF" metalness={0.9} roughness={0.04} />
          </mesh>
        </group>
      );
    case "chair":
      return <ChairModel w={w} d={d} colour={colour} accent={palette.accent} />;
    default:
      return <Table w={w} d={d} h={h} colour={colour} />;
  }
}

function Room({ config, selectedId, onSelect, onMove, clampPoint, isValid, view }: Props) {
  const { width, length, height } = config.room;
  const [drag, setDrag] = useState<{ id: string; x: number; z: number; valid: boolean } | null>(null);
  const palette = paletteFor(config);
  const floorMap = useMemo(() => floorTexture(config.style.floor, width, length), [config.style.floor, width, length]);
  const wallMap = useMemo(() => wallTexture(palette.wall), [palette.wall]);
  const artX = config.openings.some((opening) => opening.wall === "north" && opening.kind === "window") ? width * 0.22 : 0;

  useEffect(() => () => floorMap?.dispose(), [floorMap]);
  useEffect(() => () => wallMap?.dispose(), [wallMap]);

  useEffect(() => {
    function end() {
      setDrag(null);
    }
    window.addEventListener("pointerup", end);
    return () => window.removeEventListener("pointerup", end);
  }, []);

  function floorPoint(event: { point: THREE.Vector3 }) {
    if (!drag) return;
    const snappedX = Math.round(event.point.x * 10) / 10;
    const snappedZ = Math.round(event.point.z * 10) / 10;
    const clamped = clampPoint(drag.id, snappedX, snappedZ);
    setDrag({ ...drag, ...clamped, valid: isValid(drag.id, clamped.x, clamped.z) });
  }

  return (
    <group>
      <SoftShadows size={26} samples={16} focus={0.65} />
      <Environment resolution={256} frames={1}>
        <Lightformer intensity={1.5} position={[0, height, -length / 2]} scale={[width, height, 1]} color="#FFF4E2" />
        <Lightformer intensity={0.8} position={[-width / 2, height * 0.5, 0]} rotation={[0, Math.PI / 2, 0]} scale={[length, height, 1]} color="#EAF7FF" />
        <Lightformer intensity={0.6} position={[width / 2, height * 0.5, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[length, height, 1]} color="#FFF0DA" />
        <Lightformer intensity={0.5} position={[0, height * 0.55, length / 2]} rotation={[0, Math.PI, 0]} scale={[width, height, 1]} color="#FFFFFF" />
      </Environment>

      <ambientLight intensity={config.style.mood === "evening" ? 0.18 : 0.45} />
      <hemisphereLight args={["#FFF9EF", palette.floor, config.style.mood === "evening" ? 0.18 : 0.5]} />
      <directionalLight
        position={[width * 0.55, height * 1.5, length * 0.7]}
        intensity={config.style.mood === "evening" ? 0.3 : 1.5}
        color="#FFF4E0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00015}
        shadow-camera-left={-width}
        shadow-camera-right={width}
        shadow-camera-top={height * 2}
        shadow-camera-bottom={-height}
      />
      <pointLight position={[-width / 2 + 2.5, height * 0.62, -length / 2 + 1.2]} intensity={config.style.mood === "evening" ? 2.5 : 8} color="#DFF3FF" distance={Math.max(width, length) * 1.5} />
      <pointLight position={[0, height * 0.8, length * 0.15]} intensity={config.style.mood === "evening" ? 1.2 : 3} color="#FFE5BF" distance={Math.max(width, length)} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[width, length]} />
        <meshStandardMaterial
          map={floorMap ?? undefined}
          color={floorMap ? "#ffffff" : palette.floor}
          roughness={config.style.floor === "marble" ? 0.22 : config.style.floor === "carpet" ? 0.95 : 0.55}
          metalness={config.style.floor === "marble" ? 0.08 : 0}
        />
      </mesh>

      <WallPanel width={width} height={height} z={-length / 2} colour={palette.wall} map={wallMap} />
      <mesh position={[-width / 2, height / 2, 0]} receiveShadow>
        <boxGeometry args={[0.16, height, length]} />
        <meshStandardMaterial color={wallMap ? "#ffffff" : palette.wall} map={wallMap ?? undefined} roughness={0.94} />
      </mesh>
      <mesh position={[width / 2, height / 2, 0]} receiveShadow>
        <boxGeometry args={[0.16, height, length]} />
        <meshStandardMaterial color={wallMap ? "#ffffff" : palette.wall} map={wallMap ?? undefined} roughness={0.94} />
      </mesh>

      {view !== "top" ? (
        <mesh position={[0, height, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[width, length]} />
          <meshStandardMaterial color="#F8F4EC" roughness={0.96} side={THREE.DoubleSide} />
        </mesh>
      ) : null}

      {config.style.wallFinish === "kashi" ? <KashiDado width={width} z={-length / 2 + 0.1} /> : null}
      {config.style.wallFinish === "wood" ? (
        <SlatPanel width={width * 0.96} height={Math.min(2.35, height * 0.34)} z={-length / 2 + 0.1} colour={palette.wood} />
      ) : null}
      {config.style.wallFinish === "wallpaper" ? (
        <mesh position={[0, height / 2, -length / 2 + 0.1]} receiveShadow>
          <planeGeometry args={[width - 0.2, height]} />
          <meshStandardMaterial color={palette.accent} roughness={0.9} opacity={0.18} transparent />
        </mesh>
      ) : null}

      {["lounge", "bedroom", "office", "cafe", "salon", "dining"].includes(config.room.type) ? (
        <>
          <ArtFrame position={[artX - 1.6, height * 0.63, -length / 2 + 0.11]} width={2.5} height={3.3} variant={0} />
          <ArtFrame position={[artX + 1.6, height * 0.63, -length / 2 + 0.11]} width={2.5} height={3.3} variant={1} />
        </>
      ) : null}

      <mesh position={[0, 0.06, -length / 2 + 0.08]}>
        <boxGeometry args={[width, 0.12, 0.18]} />
        <meshStandardMaterial color="#F7F4EC" />
      </mesh>
      <mesh position={[-width / 2 + 0.08, 0.06, 0]}>
        <boxGeometry args={[0.18, 0.12, length]} />
        <meshStandardMaterial color="#F7F4EC" />
      </mesh>
      <mesh position={[width / 2 - 0.08, 0.06, 0]}>
        <boxGeometry args={[0.18, 0.12, length]} />
        <meshStandardMaterial color="#F7F4EC" />
      </mesh>

      {config.style.ceiling === "false" ? (
        <group>
          <mesh position={[0, height - 0.18, -length / 2 + 0.35]}>
            <boxGeometry args={[width - 1, 0.06, 0.16]} />
            <meshStandardMaterial color="#FFF3D6" emissive="#FFE2B8" emissiveIntensity={config.style.mood === "evening" ? 2 : 0.4} />
          </mesh>
          <mesh position={[0, height - 0.18, length / 2 - 0.35]}>
            <boxGeometry args={[width - 1, 0.06, 0.16]} />
            <meshStandardMaterial color="#FFF3D6" emissive="#FFE2B8" emissiveIntensity={config.style.mood === "evening" ? 2 : 0.4} />
          </mesh>
        </group>
      ) : null}

      {config.openings.map((opening) => (
        <OpeningFrame key={opening.id} opening={opening} roomWidth={width} roomLength={length} roomHeight={height} />
      ))}

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.01, 0]}
        onPointerMove={floorPoint}
        onPointerUp={() => {
          if (drag?.valid) onMove(drag.id, drag.x, drag.z);
          setDrag(null);
        }}
        onPointerLeave={() => setDrag(null)}
      >
        <planeGeometry args={[width, length]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {config.furniture.map((item) => {
        const def = CATALOGUE_BY_ID[item.catalogueId];
        if (!def) return null;
        const isDragging = drag?.id === item.id;
        const position = isDragging && drag ? { x: drag.x, z: drag.z } : { x: item.x, z: item.z };
        const fp = footprint(def, item.rotation, item.scale);
        const selected = selectedId === item.id;
        const invalid = isDragging && drag ? !drag.valid : false;
        const y = def.kind === "pendant" ? 0 : 0;
        return (
          <group
            key={item.id}
            position={[position.x, y, position.z]}
            rotation={[0, (item.rotation * Math.PI) / 180, 0]}
            onPointerDown={(event) => {
              event.stopPropagation();
              onSelect(item.id);
              setDrag({ id: item.id, x: item.x, z: item.z, valid: true });
            }}
            onPointerOver={() => {
              document.body.style.cursor = "grab";
            }}
            onPointerOut={() => {
              document.body.style.cursor = "auto";
            }}
          >
            <FurnitureModel item={item} config={config} />
            {selected ? (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
                <ringGeometry args={[Math.max(fp.w, fp.d) * 0.55, Math.max(fp.w, fp.d) * 0.6, 40]} />
                <meshBasicMaterial color={invalid ? "#E2533F" : "#27A9B8"} side={THREE.DoubleSide} />
              </mesh>
            ) : null}
            {invalid ? (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
                <planeGeometry args={[fp.w, fp.d]} />
                <meshBasicMaterial color="#E2533F" transparent opacity={0.35} />
              </mesh>
            ) : null}
          </group>
        );
      })}

      <ContactShadows position={[0, 0.02, 0]} opacity={config.style.mood === "evening" ? 0.5 : 0.32} scale={Math.max(width, length) * 1.5} blur={2.4} far={8} />
    </group>
  );
}

function CameraRig({ view, config }: { view: SceneViewMode; config: DesignConfig }) {
  const { camera } = useThree();
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);

  useEffect(() => {
    const { width, length, height } = config.room;
    if (view === "top") {
      camera.position.set(0, Math.max(width, length, height) * 1.9, 0.01);
      camera.lookAt(0, 0, 0);
    } else if (view === "walk") {
      camera.position.set(0, height * 0.58, length / 2 - 1);
      camera.lookAt(0, height * 0.52, -length / 2);
    } else {
      camera.position.set(-width * 0.42, height * 0.7, length * 0.92);
      camera.lookAt(0, height * 0.4, -length * 0.12);
    }
    camera.updateProjectionMatrix();
    if (controls.current) {
      controls.current.target.set(0, view === "walk" ? height * 0.5 : height * 0.38, view === "3d" ? -length * 0.12 : 0);
      controls.current.update();
    }
  }, [view, config.room, camera]);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enabled={view !== "walk"}
      enableDamping
      dampingFactor={0.08}
      minDistance={3}
      maxDistance={Math.max(config.room.width, config.room.length) * 3}
      maxPolarAngle={Math.PI / 2.04}
    />
  );
}

export function RoomCanvas(props: Props) {
  const { config, view } = props;
  return (
    <Canvas
      id="room-canvas"
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [20, 14, 18], fov: 56, near: 0.1, far: 250 }}
      gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
      onPointerMissed={() => props.onSelect(null)}
      onCreated={() => props.onReady?.()}
    >
      <color attach="background" args={[config.style.mood === "evening" ? "#0B1630" : "#F3F6FC"]} />
      <Room {...props} />
      <CameraRig view={view} config={config} />
    </Canvas>
  );
}
