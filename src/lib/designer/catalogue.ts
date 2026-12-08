import { z } from "zod";
import { packageIdSchema, type PackageId } from "@/lib/pricing";

export const ROOM_TYPES = ["lounge", "bedroom", "kids", "dining", "kitchen", "office", "cafe", "salon", "shop"] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

export const WALLS = ["north", "south", "east", "west"] as const;
export type Wall = (typeof WALLS)[number];

export const FLOORS = ["wood", "marble", "terrazzo", "tiles", "carpet"] as const;
export const WALL_FINISHES = ["paint", "wallpaper", "wood", "kashi"] as const;
export const CEILINGS = ["plain", "false"] as const;
export const MOODS = ["day", "evening"] as const;

export type FurnitureKind =
  | "sofa"
  | "armchair"
  | "coffee-table"
  | "dining-table"
  | "chair"
  | "bed"
  | "wardrobe"
  | "desk"
  | "bookshelf"
  | "tv-unit"
  | "rug"
  | "plant"
  | "lamp"
  | "pendant"
  | "counter"
  | "side-table"
  | "mirror"
  | "tv";

export type ColourRole = "upholstery" | "wood" | "accent" | "metal" | "plant" | "white" | "screen";

export type FurnitureDef = {
  id: string;
  labelEn: string;
  labelUr: string;
  category: string;
  kind: FurnitureKind;
  width: number;
  depth: number;
  height: number;
  price: number;
  colour: ColourRole;
  collision?: boolean;
};

export const CATALOGUE: FurnitureDef[] = [
  { id: "sofa-3", labelEn: "Three-seat sofa", labelUr: "تین نشستوں والا صوفہ", category: "Seating", kind: "sofa", width: 6.5, depth: 3, height: 2.9, price: 92000, colour: "upholstery" },
  { id: "sofa-2", labelEn: "Two-seat sofa", labelUr: "دو نشستوں والا صوفہ", category: "Seating", kind: "sofa", width: 5, depth: 3, height: 2.9, price: 64000, colour: "upholstery" },
  { id: "armchair", labelEn: "Accent armchair", labelUr: "نمایاں آرام کرسی", category: "Seating", kind: "armchair", width: 2.8, depth: 2.8, height: 2.9, price: 38000, colour: "upholstery" },
  { id: "dining-chair", labelEn: "Dining chair", labelUr: "ڈائننگ کرسی", category: "Seating", kind: "chair", width: 1.7, depth: 1.7, height: 3.1, price: 12000, colour: "wood" },
  { id: "coffee-table", labelEn: "Coffee table", labelUr: "کافی ٹیبل", category: "Tables", kind: "coffee-table", width: 3.5, depth: 2, height: 1.4, price: 22000, colour: "wood" },
  { id: "dining-table", labelEn: "Dining table", labelUr: "ڈائننگ ٹیبل", category: "Tables", kind: "dining-table", width: 5.5, depth: 3, height: 2.5, price: 55000, colour: "wood" },
  { id: "side-table", labelEn: "Side table", labelUr: "سائیڈ ٹیبل", category: "Tables", kind: "side-table", width: 1.7, depth: 1.7, height: 1.9, price: 9500, colour: "wood" },
  { id: "desk", labelEn: "Work desk", labelUr: "کام کی میز", category: "Work", kind: "desk", width: 4.2, depth: 2.1, height: 2.5, price: 28000, colour: "wood" },
  { id: "bed-double", labelEn: "Double bed with storage", labelUr: "اسٹوریج کے ساتھ ڈبل بیڈ", category: "Bedroom", kind: "bed", width: 5, depth: 6.5, height: 3.5, price: 85000, colour: "upholstery" },
  { id: "wardrobe", labelEn: "Three-door wardrobe", labelUr: "تین دروازوں والی الماری", category: "Storage", kind: "wardrobe", width: 6, depth: 2, height: 7, price: 96000, colour: "wood" },
  { id: "bookshelf", labelEn: "Open bookshelf", labelUr: "کھلی کتابوں کی الماری", category: "Storage", kind: "bookshelf", width: 3, depth: 1.2, height: 6, price: 26000, colour: "wood" },
  { id: "tv-unit", labelEn: "TV unit", labelUr: "ٹی وی یونٹ", category: "Media", kind: "tv-unit", width: 5.5, depth: 1.5, height: 1.8, price: 34000, colour: "wood" },
  { id: "tv", labelEn: "Wall TV", labelUr: "دیواری ٹی وی", category: "Media", kind: "tv", width: 4, depth: 0.35, height: 2.3, price: 45000, colour: "screen", collision: false },
  { id: "rug", labelEn: "Area rug", labelUr: "فرش", category: "Soft furnishing", kind: "rug", width: 8, depth: 5, height: 0.08, price: 18000, colour: "accent", collision: false },
  { id: "plant", labelEn: "Potted plant", labelUr: "گملے والا پودا", category: "Decor", kind: "plant", width: 1.6, depth: 1.6, height: 4, price: 4500, colour: "plant", collision: false },
  { id: "floor-lamp", labelEn: "Floor lamp", labelUr: "فرش لیمپ", category: "Lighting", kind: "lamp", width: 1.2, depth: 1.2, height: 5, price: 9000, colour: "metal", collision: false },
  { id: "pendant", labelEn: "Pendant light", labelUr: "پینڈنٹ لائٹ", category: "Lighting", kind: "pendant", width: 1.6, depth: 1.6, height: 1, price: 7000, colour: "metal", collision: false },
  { id: "counter", labelEn: "Counter / island", labelUr: "کاؤنٹر / آئی لینڈ", category: "Commercial", kind: "counter", width: 8, depth: 2.5, height: 3, price: 75000, colour: "wood" },
  { id: "mirror", labelEn: "Full-length mirror", labelUr: "لمبا آئینہ", category: "Decor", kind: "mirror", width: 2.4, depth: 0.25, height: 5, price: 15000, colour: "white", collision: false },
];

export const CATALOGUE_BY_ID = Object.fromEntries(CATALOGUE.map((item) => [item.id, item]));

export type StylePreset = {
  slug: string;
  nameEn: string;
  nameUr: string;
  wall: string;
  floor: string;
  upholstery: string;
  accent: string;
  floorType: (typeof FLOORS)[number];
  wallFinish: (typeof WALL_FINISHES)[number];
};

export const STYLE_PRESETS: StylePreset[] = [
  { slug: "contemporary-desi", nameEn: "Contemporary Pakistani", nameUr: "عصری دیسی", wall: "#EFE5D6", floor: "#C9A66B", upholstery: "#D8CBB6", accent: "#8C3B2E", floorType: "wood", wallFinish: "wood" },
  { slug: "coastal-clifton", nameEn: "Coastal Clifton", nameUr: "ساحلی کلفٹن", wall: "#EAF4F4", floor: "#D8C3A5", upholstery: "#9CC7D6", accent: "#27A9B8", floorType: "marble", wallFinish: "paint" },
  { slug: "modern-minimal", nameEn: "Modern Minimal", nameUr: "جدید سادہ", wall: "#F3F6FC", floor: "#DDE2F0", upholstery: "#C7CEDA", accent: "#141A33", floorType: "terrazzo", wallFinish: "paint" },
  { slug: "boho-rooftop", nameEn: "Boho Rooftop", nameUr: "بوہو چھت", wall: "#F7F1E3", floor: "#B5653A", upholstery: "#E9D8A6", accent: "#2E6B57", floorType: "tiles", wallFinish: "wallpaper" },
  { slug: "industrial-cafe", nameEn: "Industrial Café", nameUr: "صنعتی کیفے", wall: "#D9D4CC", floor: "#8C5A3B", upholstery: "#8C5A3B", accent: "#3B3B3B", floorType: "wood", wallFinish: "wood" },
  { slug: "kashi-revival", nameEn: "Kashi Revival", nameUr: "کاشی احیا", wall: "#FFFFFF", floor: "#DDE2F0", upholstery: "#27A9B8", accent: "#1F4FA8", floorType: "marble", wallFinish: "kashi" },
];

export const ROOM_DEFAULTS: Record<RoomType, { width: number; length: number; height: number }> = {
  lounge: { width: 16, length: 12, height: 10 },
  bedroom: { width: 12, length: 12, height: 10 },
  kids: { width: 11, length: 10, height: 10 },
  dining: { width: 12, length: 10, height: 10 },
  kitchen: { width: 10, length: 8, height: 10 },
  office: { width: 12, length: 10, height: 10 },
  cafe: { width: 20, length: 16, height: 12 },
  salon: { width: 18, length: 14, height: 11 },
  shop: { width: 16, length: 12, height: 11 },
};

export const openingSchema = z.object({
  id: z.string().min(1),
  wall: z.enum(WALLS),
  offset: z.number().min(-40).max(40),
  width: z.number().min(1).max(20),
  height: z.number().min(1).max(12),
  kind: z.enum(["window", "door"]),
});

export const furniturePlacementSchema = z.object({
  id: z.string().min(1),
  catalogueId: z.string().min(1),
  x: z.number().min(-60).max(60),
  z: z.number().min(-60).max(60),
  rotation: z.number().min(-360).max(360),
  scale: z.number().min(0.5).max(1.6),
});

export const designConfigSchema = z.object({
  version: z.literal(1),
  room: z.object({
    type: z.enum(ROOM_TYPES),
    width: z.number().min(6).max(50),
    length: z.number().min(6).max(50),
    height: z.number().min(7).max(16),
  }),
  openings: z.array(openingSchema).max(24),
  furniture: z.array(furniturePlacementSchema).max(80),
  style: z.object({
    preset: z.string().min(1),
    wallColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    floor: z.enum(FLOORS),
    wallFinish: z.enum(WALL_FINISHES),
    ceiling: z.enum(CEILINGS),
    mood: z.enum(MOODS),
    packageId: packageIdSchema,
    addOnIds: z.array(z.string()).max(20),
  }),
  photoUrl: z.string().max(500).optional(),
  name: z.string().max(80).optional(),
});

export type Opening = z.infer<typeof openingSchema>;
export type FurniturePlacement = z.infer<typeof furniturePlacementSchema>;
export type DesignConfig = z.infer<typeof designConfigSchema>;

export function roomArea(config: DesignConfig): number {
  return Math.round(config.room.width * config.room.length);
}

export function footprint(def: FurnitureDef, rotation: number, scale: number): { w: number; d: number } {
  const quarter = Math.abs(Math.round(rotation / 90)) % 2 === 1;
  const w = (quarter ? def.depth : def.width) * scale;
  const d = (quarter ? def.width : def.depth) * scale;
  return { w, d };
}

export function clampPlacement(
  config: DesignConfig,
  def: FurnitureDef,
  x: number,
  z: number,
  rotation: number,
  scale: number,
): { x: number; z: number } {
  const { w, d } = footprint(def, rotation, scale);
  const maxX = Math.max(0, config.room.width / 2 - w / 2 - 0.15);
  const maxZ = Math.max(0, config.room.length / 2 - d / 2 - 0.15);
  return {
    x: Math.round(Math.min(maxX, Math.max(-maxX, x)) * 10) / 10,
    z: Math.round(Math.min(maxZ, Math.max(-maxZ, z)) * 10) / 10,
  };
}

export function overlaps(
  config: DesignConfig,
  placement: FurniturePlacement,
  x: number,
  z: number,
): boolean {
  const def = CATALOGUE_BY_ID[placement.catalogueId];
  if (!def || def.collision === false) return false;
  const a = footprint(def, placement.rotation, placement.scale);
  const aBox = { minX: x - a.w / 2, maxX: x + a.w / 2, minZ: z - a.d / 2, maxZ: z + a.d / 2 };

  return config.furniture.some((other) => {
    if (other.id === placement.id) return false;
    const otherDef = CATALOGUE_BY_ID[other.catalogueId];
    if (!otherDef || otherDef.collision === false) return false;
    const b = footprint(otherDef, other.rotation, other.scale);
    const bBox = {
      minX: other.x - b.w / 2,
      maxX: other.x + b.w / 2,
      minZ: other.z - b.d / 2,
      maxZ: other.z + b.d / 2,
    };
    return aBox.minX < bBox.maxX && aBox.maxX > bBox.minX && aBox.minZ < bBox.maxZ && aBox.maxZ > bBox.minZ;
  });
}

export function canPlace(config: DesignConfig, placement: FurniturePlacement, x: number, z: number): boolean {
  return !overlaps(config, placement, x, z);
}

export function starterFurniture(roomType: RoomType, width: number, length: number): FurniturePlacement[] {
  let counter = 0;
  const uid = () => `${roomType}-${counter++}`;
  const back = -length / 2;

  if (roomType === "bedroom" || roomType === "kids") {
    return [
      { id: uid(), catalogueId: "bed-double", x: 0, z: back + 3.6, rotation: 0, scale: 1 },
      { id: uid(), catalogueId: "wardrobe", x: -width / 2 + 3.2, z: 0, rotation: 90, scale: 1 },
      { id: uid(), catalogueId: "side-table", x: 3.2, z: back + 1.4, rotation: 0, scale: 1 },
      { id: uid(), catalogueId: "rug", x: 0, z: back + 4.2, rotation: 0, scale: 0.9 },
      { id: uid(), catalogueId: "plant", x: width / 2 - 1.2, z: length / 2 - 1.2, rotation: 0, scale: 1 },
    ];
  }
  if (roomType === "dining") {
    return [
      { id: uid(), catalogueId: "dining-table", x: 0, z: 0, rotation: 0, scale: 1 },
      { id: uid(), catalogueId: "dining-chair", x: -1.6, z: -2.2, rotation: 0, scale: 1 },
      { id: uid(), catalogueId: "dining-chair", x: 1.6, z: -2.2, rotation: 0, scale: 1 },
      { id: uid(), catalogueId: "dining-chair", x: -1.6, z: 2.2, rotation: 180, scale: 1 },
      { id: uid(), catalogueId: "dining-chair", x: 1.6, z: 2.2, rotation: 180, scale: 1 },
      { id: uid(), catalogueId: "pendant", x: 0, z: 0, rotation: 0, scale: 1 },
    ];
  }
  if (roomType === "office") {
    return [
      { id: uid(), catalogueId: "desk", x: 0, z: back + 2, rotation: 0, scale: 1 },
      { id: uid(), catalogueId: "dining-chair", x: 0, z: back + 3.8, rotation: 180, scale: 1 },
      { id: uid(), catalogueId: "bookshelf", x: -width / 2 + 1, z: 0, rotation: 90, scale: 1 },
      { id: uid(), catalogueId: "plant", x: width / 2 - 1.2, z: length / 2 - 1.2, rotation: 0, scale: 1 },
    ];
  }
  if (roomType === "cafe" || roomType === "salon" || roomType === "shop") {
    return [
      { id: uid(), catalogueId: "counter", x: 0, z: back + 2, rotation: 0, scale: 1 },
      { id: uid(), catalogueId: "dining-chair", x: -3, z: 2, rotation: 180, scale: 1 },
      { id: uid(), catalogueId: "dining-chair", x: 3, z: 2, rotation: 180, scale: 1 },
      { id: uid(), catalogueId: "pendant", x: 0, z: 0, rotation: 0, scale: 1 },
      { id: uid(), catalogueId: "plant", x: width / 2 - 1.2, z: length / 2 - 1.2, rotation: 0, scale: 1 },
    ];
  }

  return [
    { id: uid(), catalogueId: "sofa-3", x: 0, z: back + 2.2, rotation: 0, scale: 1 },
    { id: uid(), catalogueId: "rug", x: 0, z: 0.5, rotation: 0, scale: 1 },
    { id: uid(), catalogueId: "coffee-table", x: 0, z: 0.6, rotation: 0, scale: 1 },
    { id: uid(), catalogueId: "tv-unit", x: width / 2 - 1.1, z: 0, rotation: 270, scale: 1 },
    { id: uid(), catalogueId: "plant", x: width / 2 - 1.2, z: back + 1.2, rotation: 0, scale: 1 },
    { id: uid(), catalogueId: "pendant", x: 0, z: 0, rotation: 0, scale: 1 },
  ];
}

export function defaultConfig(roomType: RoomType = "lounge", presetSlug = "contemporary-desi"): DesignConfig {
  const preset = STYLE_PRESETS.find((item) => item.slug === presetSlug) ?? STYLE_PRESETS[0];
  const dims = ROOM_DEFAULTS[roomType];
  return {
    version: 1,
    room: { type: roomType, ...dims },
    openings: [
      { id: "win-1", wall: "north", offset: -dims.width / 2 + 3.2, width: 4.5, height: 4.5, kind: "window" },
    ],
    furniture: starterFurniture(roomType, dims.width, dims.length),
    style: {
      preset: preset.slug,
      wallColor: preset.wall,
      floor: preset.floorType,
      wallFinish: preset.wallFinish,
      ceiling: "false",
      mood: "day",
      packageId: "SIGNATURE",
      addOnIds: [],
    },
    name: "",
  };
}

export function bom(config: DesignConfig): { def: FurnitureDef; qty: number; total: number }[] {
  const counts = new Map<string, number>();
  for (const item of config.furniture) counts.set(item.catalogueId, (counts.get(item.catalogueId) ?? 0) + 1);
  return [...counts.entries()]
    .map(([id, qty]) => {
      const def = CATALOGUE_BY_ID[id];
      return def ? { def, qty, total: def.price * qty } : null;
    })
    .filter((row): row is { def: FurnitureDef; qty: number; total: number } => Boolean(row));
}

export function packageLabel(packageId: PackageId, locale: string): string {
  const labels: Record<PackageId, { en: string; ur: string }> = {
    ESSENTIAL: { en: "Essential", ur: "اسنشل" },
    SIGNATURE: { en: "Signature", ur: "سگنیچر" },
    PREMIUM: { en: "Premium", ur: "پریمیم" },
    DESIGN_ONLY: { en: "Design only", ur: "صرف ڈیزائن" },
  };
  return locale === "ur" ? labels[packageId].ur : labels[packageId].en;
}
