"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import {
  CATALOGUE_BY_ID,
  STYLE_PRESETS,
  footprint,
  type DesignConfig,
  type FurniturePlacement,
} from "@/lib/designer/catalogue";

export type ViewMode = "3d" | "top" | "walk";

type Props = {
  config: DesignConfig;
  selectedId: string | null;
  view: ViewMode;
  onSelect: (id: string | null) => void;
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

function WallPanel({ width, height, z, colour }: { width: number; height: number; z: number; colour: string }) {
  return (
    <mesh position={[0, height / 2, z]} receiveShadow>
      <boxGeometry args={[width, height, 0.16]} />
      <meshStandardMaterial color={colour} roughness={0.92} />
    </mesh>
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
  const position: [number, number, number] = isNorthSouth
    ? [opening.offset, opening.height / 2 + 0.6, wallZ]
    : [wallX, opening.height / 2 + 0.6, opening.offset];
  const width = Math.min(opening.width, roomWidth - 0.6);
  const height = Math.min(opening.height, roomHeight - 1.4);
  const bar = 0.12;

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          color={opening.kind === "door" ? "#8C5A3B" : "#CFE8EF"}
          roughness={opening.kind === "door" ? 0.7 : 0.15}
          metalness={opening.kind === "window" ? 0.1 : 0}
          transparent={opening.kind === "window"}
          opacity={opening.kind === "window" ? 0.55 : 1}
        />
      </mesh>
      {opening.kind === "window" ? (
        <>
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
  const leg = 0.16;
  return (
    <group>
      <mesh position={[0, h - 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.16, d]} />
        <meshStandardMaterial color={colour} roughness={0.55} />
      </mesh>
      {[
        [-w / 2 + 0.25, -d / 2 + 0.25],
        [w / 2 - 0.25, -d / 2 + 0.25],
        [-w / 2 + 0.25, d / 2 - 0.25],
        [w / 2 - 0.25, d / 2 - 0.25],
      ].map(([x, z], index) => (
        <mesh key={index} position={[x, (h - 0.16) / 2, z]} castShadow>
          <boxGeometry args={[leg, h - 0.16, leg]} />
          <meshStandardMaterial color={colour} roughness={0.6} />
        </mesh>
      ))}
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
      return (
        <group>
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, 0.9, d]} />
            <meshStandardMaterial color={colour} roughness={0.8} />
          </mesh>
          <mesh position={[0, 1.15, -d / 2 + 0.24]} castShadow>
            <boxGeometry args={[w, 1.5, 0.48]} />
            <meshStandardMaterial color={colour} roughness={0.8} />
          </mesh>
          <mesh position={[-w / 2 + 0.2, 0.95, 0]} castShadow>
            <boxGeometry args={[0.4, 1.1, d]} />
            <meshStandardMaterial color={colour} roughness={0.8} />
          </mesh>
          <mesh position={[w / 2 - 0.2, 0.95, 0]} castShadow>
            <boxGeometry args={[0.4, 1.1, d]} />
            <meshStandardMaterial color={colour} roughness={0.8} />
          </mesh>
          <mesh position={[-w / 4 + 0.1, 1.02, 0.1]} castShadow>
            <boxGeometry args={[w / 2 - 0.55, 0.24, d - 0.7]} />
            <meshStandardMaterial color={palette.accent} roughness={0.85} />
          </mesh>
          <mesh position={[w / 4 - 0.1, 1.02, 0.1]} castShadow>
            <boxGeometry args={[w / 2 - 0.55, 0.24, d - 0.7]} />
            <meshStandardMaterial color={palette.accent} roughness={0.85} />
          </mesh>
          <mesh position={[-w / 2 + 0.45, 1.35, -d / 2 + 0.55]} rotation={[0, 0, -0.15]} castShadow>
            <boxGeometry args={[0.7, 0.7, 0.16]} />
            <meshStandardMaterial color={palette.accent} />
          </mesh>
        </group>
      );
    case "bed":
      return (
        <group>
          <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, 0.7, d]} />
            <meshStandardMaterial color={colour} roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.82, 0]} castShadow>
            <boxGeometry args={[w - 0.3, 0.45, d - 0.3]} />
            <meshStandardMaterial color={palette.white} roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.1, -d / 2 + 0.2]} castShadow>
            <boxGeometry args={[w, 2.3, 0.3]} />
            <meshStandardMaterial color={palette.accent} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.95, d / 4]} castShadow>
            <boxGeometry args={[w - 0.2, 0.12, d / 2]} />
            <meshStandardMaterial color={palette.accent} roughness={0.85} />
          </mesh>
          <mesh position={[-w / 4, 1.12, -d / 2 + 0.75]} rotation={[-0.12, 0, 0]} castShadow>
            <boxGeometry args={[w / 2 - 0.3, 0.22, 0.9]} />
            <meshStandardMaterial color={palette.white} />
          </mesh>
          <mesh position={[w / 4, 1.12, -d / 2 + 0.75]} rotation={[-0.12, 0, 0]} castShadow>
            <boxGeometry args={[w / 2 - 0.3, 0.22, 0.9]} />
            <meshStandardMaterial color={palette.white} />
          </mesh>
        </group>
      );
    case "wardrobe":
      return (
        <group>
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial color={colour} roughness={0.6} />
          </mesh>
          {[-1, 0, 1].map((slot) => (
            <mesh key={slot} position={[slot * (w / 3), h / 2, d / 2 + 0.01]}>
              <boxGeometry args={[0.04, h - 0.2, 0.03]} />
              <meshStandardMaterial color="#5B3B28" />
            </mesh>
          ))}
          {[-0.5, 0.5].map((slot) => (
            <mesh key={slot} position={[slot * (w / 3), h / 2, d / 2 + 0.05]}>
              <boxGeometry args={[0.08, 0.5, 0.08]} />
              <meshStandardMaterial color="#D9A05B" metalness={0.5} roughness={0.3} />
            </mesh>
          ))}
        </group>
      );
    case "bookshelf":
      return (
        <group>
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial color={colour} roughness={0.7} />
          </mesh>
          {[0.25, 0.5, 0.75].map((ratio) => (
            <mesh key={ratio} position={[0, h * ratio, d / 2 + 0.01]}>
              <boxGeometry args={[w - 0.2, 0.08, 0.03]} />
              <meshStandardMaterial color="#5B3B28" />
            </mesh>
          ))}
        </group>
      );
    case "desk":
      return (
        <group>
          <Table w={w} d={d} h={h} colour={colour} />
          <mesh position={[0, h + 0.7, -d / 2 + 0.25]} castShadow>
            <boxGeometry args={[w * 0.55, 0.85, 0.08]} />
            <meshStandardMaterial color="#141A33" />
          </mesh>
          <mesh position={[0, h + 0.35, -d / 2 + 0.25]}>
            <boxGeometry args={[0.12, 0.5, 0.12]} />
            <meshStandardMaterial color="#3B3B3B" />
          </mesh>
        </group>
      );
    case "tv-unit":
      return (
        <group>
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, 1.1, d]} />
            <meshStandardMaterial color={colour} roughness={0.6} />
          </mesh>
          <mesh position={[0, 2.1, -d / 2 + 0.1]} castShadow>
            <boxGeometry args={[w * 0.78, h * 0.95, 0.1]} />
            <meshStandardMaterial color="#141A33" roughness={0.25} metalness={0.2} />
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
            <meshStandardMaterial color="#1E2B4A" emissive="#0B1630" emissiveIntensity={0.5} />
          </mesh>
        </group>
      );
    case "rug":
      return (
        <mesh position={[0, 0.03, 0]} receiveShadow>
          <boxGeometry args={[w, 0.05, d]} />
          <meshStandardMaterial color={palette.accent} roughness={1} opacity={0.85} transparent />
        </mesh>
      );
    case "plant":
      return (
        <group>
          <mesh position={[0, 0.45, 0]} castShadow>
            <cylinderGeometry args={[w * 0.32, w * 0.24, 0.9, 16]} />
            <meshStandardMaterial color="#B5653A" roughness={0.8} />
          </mesh>
          <mesh position={[0, 1.4, 0]} castShadow>
            <sphereGeometry args={[w * 0.42, 16, 12]} />
            <meshStandardMaterial color={palette.plant} roughness={0.9} />
          </mesh>
          <mesh position={[w * 0.18, 2.1, 0.1]} castShadow>
            <sphereGeometry args={[w * 0.3, 14, 10]} />
            <meshStandardMaterial color={palette.plant} roughness={0.9} />
          </mesh>
          <mesh position={[-w * 0.2, 2.2, -0.1]} castShadow>
            <sphereGeometry args={[w * 0.26, 14, 10]} />
            <meshStandardMaterial color="#3C8069" roughness={0.9} />
          </mesh>
        </group>
      );
    case "lamp":
      return (
        <group>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[w * 0.3, w * 0.3, 0.12, 16]} />
            <meshStandardMaterial color="#3B3B3B" />
          </mesh>
          <mesh position={[0, h / 2, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, h, 10]} />
            <meshStandardMaterial color="#3B3B3B" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0, h - 0.25, 0]} castShadow>
            <coneGeometry args={[w * 0.42, 0.7, 20, 1, true]} />
            <meshStandardMaterial color="#F2E8D5" side={THREE.DoubleSide} emissive="#FFF3D6" emissiveIntensity={0.4} />
          </mesh>
          <pointLight position={[0, h - 0.5, 0]} intensity={config.style.mood === "evening" ? 4 : 0.8} color="#FFE2B8" distance={8} />
        </group>
      );
    case "pendant":
      return (
        <group position={[0, config.room.height, 0]}>
          <mesh position={[0, -1.2, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 2.2, 6]} />
            <meshStandardMaterial color="#3B3B3B" />
          </mesh>
          <mesh position={[0, -2.25, 0]} castShadow>
            <coneGeometry args={[w * 0.55, 0.8, 24, 1, true]} />
            <meshStandardMaterial color="#D9A05B" side={THREE.DoubleSide} metalness={0.2} roughness={0.4} />
          </mesh>
          <pointLight position={[0, -2.6, 0]} intensity={config.style.mood === "evening" ? 6 : 1.2} color="#FFD9A0" distance={12} />
        </group>
      );
    case "counter":
      return (
        <group>
          <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, 2.8, d]} />
            <meshStandardMaterial color={colour} roughness={0.7} />
          </mesh>
          <mesh position={[0, 2.86, 0]} castShadow>
            <boxGeometry args={[w + 0.3, 0.16, d + 0.3]} />
            <meshStandardMaterial color="#E9D8A6" roughness={0.5} />
          </mesh>
        </group>
      );
    case "mirror":
      return (
        <group>
          <mesh position={[0, h / 2, 0]} castShadow>
            <boxGeometry args={[w, h, 0.12]} />
            <meshStandardMaterial color="#8C5A3B" roughness={0.5} />
          </mesh>
          <mesh position={[0, h / 2, 0.08]}>
            <planeGeometry args={[w - 0.25, h - 0.25]} />
            <meshStandardMaterial color="#DCE8EF" metalness={0.9} roughness={0.05} />
          </mesh>
        </group>
      );
    case "chair":
      return (
        <group>
          <mesh position={[0, 0.9, 0]} castShadow>
            <boxGeometry args={[w, 0.18, d]} />
            <meshStandardMaterial color={colour} />
          </mesh>
          <mesh position={[0, 1.55, -d / 2 + 0.1]} castShadow>
            <boxGeometry args={[w, 1.1, 0.16]} />
            <meshStandardMaterial color={colour} />
          </mesh>
          {[
            [-w / 2 + 0.15, -d / 2 + 0.15],
            [w / 2 - 0.15, -d / 2 + 0.15],
            [-w / 2 + 0.15, d / 2 - 0.15],
            [w / 2 - 0.15, d / 2 - 0.15],
          ].map(([x, z], index) => (
            <mesh key={index} position={[x, 0.45, z]}>
              <boxGeometry args={[0.1, 0.9, 0.1]} />
              <meshStandardMaterial color={colour} />
            </mesh>
          ))}
        </group>
      );
    default:
      return <Table w={w} d={d} h={h} colour={colour} />;
  }
}

function Room({ config, selectedId, onSelect, onMove, clampPoint, isValid }: Props) {
  const { width, length, height } = config.room;
  const [drag, setDrag] = useState<{ id: string; x: number; z: number; valid: boolean } | null>(null);
  const palette = paletteFor(config);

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
      <ambientLight intensity={config.style.mood === "evening" ? 0.25 : 0.72} />
      <hemisphereLight args={["#FFFFFF", palette.floor, config.style.mood === "evening" ? 0.2 : 0.55]} />
      <directionalLight
        position={[width * 0.6, height * 1.6, length * 0.8]}
        intensity={config.style.mood === "evening" ? 0.35 : 1.15}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[width, length]} />
        <meshStandardMaterial color={palette.floor} roughness={config.style.floor === "marble" ? 0.28 : 0.75} metalness={config.style.floor === "marble" ? 0.08 : 0} />
      </mesh>

      <WallPanel width={width} height={height} z={-length / 2} colour={palette.wall} />
      <mesh position={[-width / 2, height / 2, 0]} receiveShadow>
        <boxGeometry args={[0.16, height, length]} />
        <meshStandardMaterial color={palette.wall} roughness={0.92} />
      </mesh>

      {config.style.wallFinish === "kashi" ? <KashiDado width={width} z={-length / 2 + 0.1} /> : null}
      {config.style.wallFinish === "wood" ? (
        <mesh position={[0, height / 2, -length / 2 + 0.1]} receiveShadow>
          <planeGeometry args={[width * 0.6, height]} />
          <meshStandardMaterial color={palette.wood} roughness={0.6} />
        </mesh>
      ) : null}
      {config.style.wallFinish === "wallpaper" ? (
        <mesh position={[0, height / 2, -length / 2 + 0.1]} receiveShadow>
          <planeGeometry args={[width - 0.2, height]} />
          <meshStandardMaterial color={palette.accent} roughness={0.9} opacity={0.25} transparent />
        </mesh>
      ) : null}

      <mesh position={[0, 0.06, -length / 2 + 0.08]}>
        <boxGeometry args={[width, 0.12, 0.18]} />
        <meshStandardMaterial color="#F7F4EC" />
      </mesh>
      <mesh position={[-width / 2 + 0.08, 0.06, 0]}>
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

function CameraRig({ view, config }: { view: ViewMode; config: DesignConfig }) {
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
      camera.position.set(width * 1.12, Math.max(width, length, height) * 1.35, length * 1.32);
      camera.lookAt(0, height * 0.25, 0);
    }
    camera.updateProjectionMatrix();
    if (controls.current) {
      controls.current.target.set(0, view === "walk" ? height * 0.5 : height * 0.22, 0);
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
      dpr={[1, 1.6]}
      camera={{ position: [20, 14, 18], fov: 48, near: 0.1, far: 250 }}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      onPointerMissed={() => props.onSelect(null)}
    >
      <color attach="background" args={[config.style.mood === "evening" ? "#0B1630" : "#F3F6FC"]} />
      <Room {...props} />
      <CameraRig view={view} config={config} />
    </Canvas>
  );
}
