"use client";

import { Component, useEffect, useMemo, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { computeQuote, formatRs, type PackageId, type PricingSettings } from "@/lib/pricing";
import {
  CATALOGUE,
  CATALOGUE_BY_ID,
  FLOORS,
  ROOM_DEFAULTS,
  ROOM_TYPES,
  STYLE_PRESETS,
  WALL_FINISHES,
  canPlace,
  clampPlacement,
  defaultConfig,
  footprint,
  overlaps,
  roomArea,
  type DesignConfig,
  type FurniturePlacement,
  type RoomType,
} from "@/lib/designer/catalogue";
import type { ViewMode } from "./room-canvas";
import { cn, pick } from "@/lib/utils";
import {
  AlertTriangle,
  Box,
  Camera,
  Check,
  Download,
  LayoutGrid,
  Loader2,
  Maximize2,
  Minus,
  Move,
  Plus,
  RotateCw,
  Save,
  Share2,
  Sofa,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";

const RoomCanvas = dynamic(() => import("./room-canvas").then((mod) => mod.RoomCanvas), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-muted">Loading 3D studio…</div>,
});

type PackageOption = { id: PackageId; name: string; rate: number };
type StyleOption = { slug: string; nameEn: string; nameUr: string; palette: string[] };

const STEPS = ["stepRoom", "stepSize", "stepOpenings", "stepFurniture", "stepStyle", "stepFinish"] as const;

const ROOM_POSTERS: Partial<Record<RoomType, string>> = {
  lounge: "/illustrations/photo-lounge.jpg",
  bedroom: "/illustrations/photo-bedroom.jpg",
  kitchen: "/illustrations/photo-kitchen.jpg",
};

function roomPoster(type: RoomType) {
  return ROOM_POSTERS[type] ?? "/illustrations/hero-room.svg";
}

class CanvasErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode; onError?: () => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("3D canvas failed", error);
    this.props.onError?.();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function PhotoPreview({
  title,
  note,
  fullLabel,
  styleName,
  src,
  fallback,
}: {
  title: string;
  note: string;
  fullLabel: string;
  styleName: string;
  src: string | null;
  fallback: string;
}) {
  const [open, setOpen] = useState(false);

  if (!src) {
    return (
      <div className="grid h-full place-items-center bg-card p-8 text-center">
        <div>
          <p className="font-display text-xl text-ink">{title}</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">{fallback}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#D8C7A8]">
      <Image
        src={src}
        alt=""
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 700px"
        className="scale-110 object-cover opacity-45 blur-2xl"
      />
      <div className="absolute inset-0 bg-black/10" />
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group relative aspect-video w-full overflow-hidden rounded-xl shadow-2xl ring-1 ring-white/40"
          aria-label={fullLabel}
        >
          <Image
            src={src}
            alt={title}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 700px"
            className="object-cover transition duration-500 group-hover:scale-[1.02]"
          />
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur">
            <Maximize2 className="size-3" aria-hidden="true" />
            {fullLabel}
          </span>
        </button>
      </div>
      <div className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ink backdrop-blur">
        {title}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent p-4 text-white">
        <p className="text-[10px] font-bold uppercase tracking-wider text-white/80">{styleName}</p>
        <p className="mt-1 max-w-md text-xs leading-relaxed text-white/90">{note}</p>
      </div>

      {open ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={() => setOpen(false)}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
            aria-label="Close"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
          <Image
            src={src}
            alt={title}
            width={1280}
            height={720}
            className="max-h-[90vh] w-auto rounded-xl object-contain shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      ) : null}
    </div>
  );
}

export function DesignerStudio({
  settings,
  packages,
  styles,
  locale,
  initialStyle,
  featureAiRender,
}: {
  settings: PricingSettings;
  packages: PackageOption[];
  styles: StyleOption[];
  locale: string;
  initialStyle?: string;
  featureAiRender: boolean;
}) {
  const t = useTranslations("designer");
  const tc = useTranslations("common");
  const router = useRouter();

  const [config, setConfig] = useState<DesignConfig>(() => defaultConfig("lounge", initialStyle));
  const [step, setStep] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<ViewMode>("3d");
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [canvasFailed, setCanvasFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [bomOpen, setBomOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [category, setCategory] = useState("All");

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time capability probe
      setWebgl(Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl")));
    } catch {
      setWebgl(false);
    }
  }, []);

  const quote = useMemo(
    () =>
      computeQuote(
        {
          areaSqft: Math.max(50, roomArea(config)),
          rooms: 1,
          packageId: config.style.packageId,
          addOnIds: config.style.addOnIds,
        },
        settings,
      ),
    [config, settings],
  );

  const selected = config.furniture.find((item) => item.id === selectedId) ?? null;
  const selectedDef = selected ? CATALOGUE_BY_ID[selected.catalogueId] : null;
  const categories = ["All", ...new Set(CATALOGUE.map((item) => item.category))];

  function updateRoom(patch: Partial<DesignConfig["room"]>) {
    setConfig((current) => ({ ...current, room: { ...current.room, ...patch } }));
  }

  function applyRoomType(type: RoomType) {
    setConfig((current) => {
      const next = defaultConfig(type, current.style.preset);
      return {
        ...next,
        name: current.name,
        photoUrl: current.photoUrl,
        style: { ...next.style, ...current.style, preset: current.style.preset },
      };
    });
    setSelectedId(null);
  }

  function updateStyle(patch: Partial<DesignConfig["style"]>) {
    setConfig((current) => ({ ...current, style: { ...current.style, ...patch } }));
  }

  function applyPreset(slug: string) {
    const preset = STYLE_PRESETS.find((item) => item.slug === slug);
    if (!preset) return;
    updateStyle({ preset: preset.slug, wallColor: preset.wall, floor: preset.floorType, wallFinish: preset.wallFinish });
  }

  function addFurniture(catalogueId: string) {
    const def = CATALOGUE_BY_ID[catalogueId];
    if (!def) return;
    // eslint-disable-next-line react-hooks/purity -- click handler, not render
    const id = `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const base: FurniturePlacement = { id, catalogueId, x: 0, z: 0, rotation: 0, scale: 1 };
    const { width, length } = config.room;
    let spot = { x: 0, z: 0 };
    let found = false;
    for (let z = -length / 2 + 2; z <= length / 2 - 2 && !found; z += 1) {
      for (let x = -width / 2 + 2; x <= width / 2 - 2 && !found; x += 1) {
        const clamped = clampPlacement(config, def, x, z, 0, 1);
        if (!overlaps(config, base, clamped.x, clamped.z)) {
          spot = clamped;
          found = true;
        }
      }
    }
    setConfig((current) => ({ ...current, furniture: [...current.furniture, { ...base, ...spot }] }));
    setSelectedId(id);
    setStep(3);
  }

  function updatePlacement(id: string, patch: Partial<FurniturePlacement>) {
    setConfig((current) => {
      const currentItem = current.furniture.find((item) => item.id === id);
      if (!currentItem) return current;
      const next = { ...currentItem, ...patch };
      const def = CATALOGUE_BY_ID[next.catalogueId];
      if (!def) return current;
      const clamped = clampPlacement(current, def, next.x, next.z, next.rotation, next.scale);
      if (overlaps(current, next, clamped.x, clamped.z)) return current;
      return {
        ...current,
        furniture: current.furniture.map((item) => (item.id === id ? { ...next, ...clamped } : item)),
      };
    });
  }

  function removePlacement(id: string) {
    setConfig((current) => ({ ...current, furniture: current.furniture.filter((item) => item.id !== id) }));
    setSelectedId(null);
  }

  function addOpening(kind: "window" | "door") {
    setConfig((current) => ({
      ...current,
      openings: [
        ...current.openings,
        {
          id: `o-${Date.now().toString(36)}`,
          wall: "north",
          offset: 0,
          width: kind === "door" ? 3 : 4.5,
          height: kind === "door" ? 7 : 4.5,
          kind,
        },
      ],
    }));
  }

  function updateOpening(id: string, patch: Partial<DesignConfig["openings"][number]>) {
    setConfig((current) => ({
      ...current,
      openings: current.openings.map((opening) => (opening.id === id ? { ...opening, ...patch } : opening)),
    }));
  }

  async function saveDesign(): Promise<string | null> {
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/api/designs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      });
      if (!response.ok) throw new Error("save failed");
      const data = (await response.json()) as { token: string };
      setToken(data.token);
      setMessage(t("savedBody"));
      return data.token;
    } catch {
      setMessage(tc("error"));
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function createHd() {
    setRendering(true);
    setMessage(null);
    try {
      const activeToken = token ?? (await saveDesign());
      if (!activeToken) return;
      const canvas = document.querySelector<HTMLCanvasElement>("#room-canvas canvas");
      if (!canvas) {
        setMessage(t("saveBefore"));
        return;
      }
      const dataUrl = canvas.toDataURL("image/png");
      const response = await fetch(`/api/designs/${activeToken}/render`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl }),
      });
      if (!response.ok) throw new Error("render failed");
      setMessage(t("hdSaved"));
    } catch {
      setMessage(tc("error"));
    } finally {
      setRendering(false);
    }
  }

  async function sendForQuote() {
    const activeToken = token ?? (await saveDesign());
    if (!activeToken) return;
    router.push(`/contact?design=${activeToken}`);
  }

  async function copyShareLink() {
    const activeToken = token ?? (await saveDesign());
    if (!activeToken) return;
    const prefix = locale === "ur" ? "/ur" : "";
    await navigator.clipboard.writeText(`${window.location.origin}${prefix}/design/s/${activeToken}`);
    setMessage(t("linkCopied"));
  }

  async function uploadPhoto(file: File) {
    setUploading(true);
    setMessage(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/uploads", { method: "POST", body });
      if (!response.ok) throw new Error("upload failed");
      const data = (await response.json()) as { url: string };
      setConfig((current) => ({ ...current, photoUrl: data.url }));
      setMessage(t("photoUploaded"));
    } catch {
      setMessage(tc("error"));
    } finally {
      setUploading(false);
    }
  }

  const area = roomArea(config);

  return (
    <div className="pb-10">
      <section className="relative overflow-hidden border-b border-line bg-[radial-gradient(circle_at_top_left,rgba(39,169,184,0.12),transparent_38%),radial-gradient(circle_at_top_right,rgba(31,79,168,0.12),transparent_42%)]">
        <div className="container-page py-8 md:py-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-cobalt/15 bg-cobalt/5 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-cobalt">
                <Sparkles className="size-3.5" aria-hidden="true" />
                Live 3D studio
              </span>
              <h1 className="display-lg mt-4">{t("title")}</h1>
              <p className="lede mt-3">{t("subtitle")}</p>
              <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-semibold text-muted">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg/80 px-3 py-1.5">
                  <Check className="size-3.5 text-turquoise" aria-hidden="true" />
                  Live pricing
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg/80 px-3 py-1.5">
                  <Check className="size-3.5 text-turquoise" aria-hidden="true" />
                  Save and share
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg/80 px-3 py-1.5">
                  <Check className="size-3.5 text-turquoise" aria-hidden="true" />
                  Real home references
                </span>
              </div>
            </div>
            <div className="inline-flex w-full flex-wrap gap-1 rounded-2xl border border-line bg-bg/90 p-1.5 shadow-[var(--shadow-soft)] backdrop-blur sm:w-auto">
              {[
                { id: "3d" as const, label: t("view3d"), icon: Box },
                { id: "top" as const, label: t("viewTop"), icon: LayoutGrid },
                { id: "walk" as const, label: t("walkMode"), icon: Move },
                { id: "photo" as const, label: t("viewPhoto"), icon: Camera },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={cn(
                    "inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition sm:flex-none",
                    view === item.id ? "bg-cobalt text-white shadow-lg shadow-cobalt/20" : "text-muted hover:bg-card hover:text-ink",
                  )}
                >
                  <item.icon className="size-3.5" aria-hidden="true" />
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="container-page pt-6">
        <div className="grid gap-4 lg:grid-cols-[310px_minmax(0,1fr)_300px]">
        <aside className="order-3 rounded-[22px] border border-line bg-bg/95 p-4 shadow-[var(--shadow-soft)] lg:order-1 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:sticky lg:top-24">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Design steps</p>
            <span className="rounded-full bg-cobalt/10 px-2 py-0.5 text-[10px] font-bold text-cobalt">{step + 1} / {STEPS.length}</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {STEPS.map((label, index) => (
              <button
                key={label}
                type="button"
                onClick={() => setStep(index)}
                className={cn(
                  "flex min-h-[54px] flex-col items-start justify-between gap-1 rounded-xl border px-2.5 py-2 text-[11px] font-semibold leading-tight transition",
                  step === index
                    ? "border-cobalt bg-cobalt text-white shadow-md shadow-cobalt/20"
                    : step > index
                      ? "border-turquoise/30 bg-turquoise/5 text-ink"
                      : "border-line bg-card text-muted hover:border-cobalt hover:text-ink",
                )}
              >
                <span
                  className={cn(
                    "flex size-5 items-center justify-center rounded-full text-[10px]",
                    step === index ? "bg-white/20 text-white" : step > index ? "bg-turquoise/15 text-turquoise" : "bg-bg text-muted",
                  )}
                >
                  {step > index ? <Check className="size-3" aria-hidden="true" /> : index + 1}
                </span>
                <span>{t(label)}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cobalt to-turquoise transition-all duration-500"
              style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
            />
          </div>

          <div className="mt-4">
            {step === 0 ? (
              <div className="space-y-4">
                <h2 className="font-display text-lg">{t("roomType")}</h2>
                <div className="grid grid-cols-2 gap-1.5">
                  {ROOM_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => applyRoomType(type)}
                      className={cn(
                        "min-h-[42px] rounded-lg border px-2 text-sm font-medium",
                        config.room.type === type ? "border-cobalt bg-cobalt text-white" : "border-line hover:border-cobalt",
                      )}
                    >
                      {t(type)}
                    </button>
                  ))}
                </div>
                <div className="field">
                  <label htmlFor="design-name">{t("roomName")}</label>
                  <input
                    id="design-name"
                    value={config.name ?? ""}
                    onChange={(event) => setConfig((current) => ({ ...current, name: event.target.value }))}
                    placeholder={locale === "ur" ? "مثلاً: بہادرآباد لاؤنج" : "e.g. Bahadurabad lounge"}
                    maxLength={80}
                  />
                </div>
                <p className="rounded-lg bg-card p-3 text-xs text-muted">
                  {t("floorArea")}: <strong className="text-ink">{area} {t("sqft")}</strong> · {config.room.width} × {config.room.length} ft
                </p>
              </div>
            ) : null}

            {step === 1 ? (
              <div className="space-y-5">
                <h2 className="font-display text-lg">{t("dimensions")}</h2>
                {[
                  { key: "width" as const, label: t("width"), min: 6, max: 30 },
                  { key: "length" as const, label: t("length"), min: 6, max: 30 },
                  { key: "height" as const, label: t("height"), min: 7, max: 14 },
                ].map((row) => (
                  <div key={row.key}>
                    <div className="flex items-center justify-between">
                      <label htmlFor={`room-${row.key}`} className="text-sm font-semibold">{row.label}</label>
                      <span className="font-display text-lg text-cobalt">{config.room[row.key]} ft</span>
                    </div>
                    <input
                      id={`room-${row.key}`}
                      type="range"
                      min={row.min}
                      max={row.max}
                      step={0.5}
                      value={config.room[row.key]}
                      onChange={(event) => updateRoom({ [row.key]: Number(event.target.value) })}
                      className="mt-2 w-full accent-[var(--cobalt)]"
                    />
                  </div>
                ))}
                <div className="grid grid-cols-2 gap-2 rounded-lg bg-card p-3 text-center">
                  <div>
                    <p className="text-[11px] text-muted">{t("sqft")}</p>
                    <p className="font-display text-xl">{area}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted">{t("sqm")}</p>
                    <p className="font-display text-xl">{(area * 0.0929).toFixed(1)}</p>
                  </div>
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-3">
                <h2 className="font-display text-lg">{t("openings")}</h2>
                <div className="flex gap-2">
                  <button type="button" onClick={() => addOpening("window")} className="btn btn-ghost btn-sm flex-1">
                    <Plus className="size-3.5" aria-hidden="true" />
                    {t("addWindow")}
                  </button>
                  <button type="button" onClick={() => addOpening("door")} className="btn btn-ghost btn-sm flex-1">
                    <Plus className="size-3.5" aria-hidden="true" />
                    {t("addDoor")}
                  </button>
                </div>
                {config.openings.length === 0 ? <p className="text-xs text-muted">{t("noOpenings")}</p> : null}
                {config.openings.map((opening) => (
                  <div key={opening.id} className="rounded-xl border border-line p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold capitalize">{opening.kind} · {t(`wall${opening.wall[0].toUpperCase()}${opening.wall.slice(1)}`)}</span>
                      <button type="button" onClick={() => setConfig((current) => ({ ...current, openings: current.openings.filter((item) => item.id !== opening.id) }))} aria-label={t("remove")} className="text-muted hover:text-pomegranate">
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <label className="field text-xs">
                        <span>{t("walls")}</span>
                        <select value={opening.wall} onChange={(event) => updateOpening(opening.id, { wall: event.target.value as typeof opening.wall })}>
                          <option value="north">{t("wallNorth")}</option>
                          <option value="south">{t("wallSouth")}</option>
                          <option value="east">{t("wallEast")}</option>
                          <option value="west">{t("wallWest")}</option>
                        </select>
                      </label>
                      <label className="field text-xs">
                        <span>{t("position")}</span>
                        <input type="number" value={opening.offset} step={0.5} onChange={(event) => updateOpening(opening.id, { offset: Number(event.target.value) })} />
                      </label>
                      <label className="field text-xs">
                        <span>{t("widthFt")}</span>
                        <input type="number" value={opening.width} min={1} max={12} step={0.5} onChange={(event) => updateOpening(opening.id, { width: Number(event.target.value) })} />
                      </label>
                      <label className="field text-xs">
                        <span>{t("heightFt")}</span>
                        <input type="number" value={opening.height} min={1} max={10} step={0.5} onChange={(event) => updateOpening(opening.id, { height: Number(event.target.value) })} />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-3">
                <h2 className="font-display text-lg">{t("catalogue")}</h2>
                <div className="flex flex-wrap gap-1">
                  {categories.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCategory(item)}
                      className={cn("rounded-full border px-2 py-0.5 text-[10px] font-semibold", category === item ? "border-cobalt bg-cobalt text-white" : "border-line text-muted")}
                    >
                      {item === "All" ? tc("all") : item}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {CATALOGUE.filter((item) => category === "All" || item.category === category).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => addFurniture(item.id)}
                      className="rounded-lg border border-line p-2 text-start hover:border-cobalt"
                    >
                      <span className="block text-xs font-semibold text-ink">{pick(locale, item.labelEn, item.labelUr)}</span>
                      <span className="mt-0.5 block text-[10px] text-muted">{item.width}×{item.depth} ft · {formatRs(item.price)}</span>
                    </button>
                  ))}
                </div>

                <h2 className="pt-2 font-display text-lg">{t("placedItems")}</h2>
                <ul className="space-y-1">
                  {config.furniture.map((item) => {
                    const def = CATALOGUE_BY_ID[item.catalogueId];
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(item.id)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-lg border px-2 py-1.5 text-start text-xs",
                            selectedId === item.id ? "border-cobalt bg-cobalt/5" : "border-line hover:border-cobalt",
                          )}
                        >
                          <span className="truncate">{def ? pick(locale, def.labelEn, def.labelUr) : item.catalogueId}</span>
                          <span className="ms-2 text-[10px] text-muted">{item.rotation}°</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {config.furniture.length ? (
                  <button type="button" onClick={() => { if (window.confirm(t("clearConfirm"))) { setConfig((current) => ({ ...current, furniture: [] })); setSelectedId(null); } }} className="text-xs font-semibold text-pomegranate">
                    {t("clear")}
                  </button>
                ) : null}
              </div>
            ) : null}

            {step === 4 ? (
              <div className="space-y-4">
                <h2 className="font-display text-lg">{t("stylePreset")}</h2>
                <div className="grid grid-cols-2 gap-1.5">
                  {styles.map((style) => (
                    <button
                      key={style.slug}
                      type="button"
                      onClick={() => applyPreset(style.slug)}
                      className={cn(
                        "rounded-lg border p-2 text-start",
                        config.style.preset === style.slug ? "border-cobalt" : "border-line hover:border-cobalt",
                      )}
                    >
                      <span className="block text-[11px] font-semibold">{pick(locale, style.nameEn, style.nameUr)}</span>
                      <span className="mt-1 flex gap-0.5">
                        {style.palette.slice(0, 4).map((colour) => (
                          <span key={colour} className="size-3 rounded-full border border-black/10" style={{ backgroundColor: colour }} />
                        ))}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="field">
                  <label htmlFor="wall-colour">{t("wallsColour")}</label>
                  <input id="wall-colour" type="color" value={config.style.wallColor} onChange={(event) => updateStyle({ wallColor: event.target.value })} className="!h-10 !p-1" />
                </div>

                <label className="field">
                  <span>{t("floor")}</span>
                  <select value={config.style.floor} onChange={(event) => updateStyle({ floor: event.target.value as typeof config.style.floor })}>
                    {FLOORS.map((floor) => (
                      <option key={floor} value={floor}>{t(`floor${floor[0].toUpperCase()}${floor.slice(1)}`)}</option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>{t("wallFinish")}</span>
                  <select value={config.style.wallFinish} onChange={(event) => updateStyle({ wallFinish: event.target.value as typeof config.style.wallFinish })}>
                    {WALL_FINISHES.map((finish) => (
                      <option key={finish} value={finish}>{t(`finish${finish[0].toUpperCase()}${finish.slice(1)}`)}</option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>{t("ceiling")}</span>
                  <select value={config.style.ceiling} onChange={(event) => updateStyle({ ceiling: event.target.value as typeof config.style.ceiling })}>
                    <option value="plain">{t("ceilingPlain")}</option>
                    <option value="false">{t("ceilingFalse")}</option>
                  </select>
                </label>

                <div>
                  <p className="text-sm font-semibold">{t("mood")}</p>
                  <div className="mt-1 grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={() => updateStyle({ mood: "day" })} className={cn("btn btn-sm", config.style.mood === "day" ? "btn-primary" : "btn-ghost")}>{t("moodDay")}</button>
                    <button type="button" onClick={() => updateStyle({ mood: "evening" })} className={cn("btn btn-sm", config.style.mood === "evening" ? "btn-primary" : "btn-ghost")}>{t("moodEvening")}</button>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-semibold">{t("package")}</p>
                  <div className="mt-1 grid gap-1">
                    {packages.map((pkg) => (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => updateStyle({ packageId: pkg.id })}
                        className={cn("flex items-center justify-between rounded-lg border px-2 py-1.5 text-xs", config.style.packageId === pkg.id ? "border-cobalt bg-cobalt/5" : "border-line")}
                      >
                        <span>{pkg.name}</span>
                        <span className="text-muted">{pkg.rate ? `${formatRs(pkg.rate)}/${t("sqft")}` : "—"}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {step === 5 ? (
              <div className="space-y-4">
                <h2 className="font-display text-lg">{t("addOns")}</h2>
                <div className="space-y-1">
                  {settings.addOns.map((addOn) => {
                    const checked = config.style.addOnIds.includes(addOn.id);
                    return (
                      <label key={addOn.id} className="flex cursor-pointer items-start gap-2 rounded-lg px-1 py-1 text-xs hover:bg-card">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            updateStyle({
                              addOnIds: checked
                                ? config.style.addOnIds.filter((id) => id !== addOn.id)
                                : [...config.style.addOnIds, addOn.id],
                            })
                          }
                          className="mt-0.5 size-4 accent-[var(--pomegranate)]"
                        />
                        <span className="flex-1">{pick(locale, addOn.labelEn, addOn.labelUr)}</span>
                        <span className="text-muted">{formatRs(addOn.price)}</span>
                      </label>
                    );
                  })}
                </div>

                <div className="field">
                  <label htmlFor="design-photo">{t("photo")}</label>
                  <input
                    id="design-photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void uploadPhoto(file);
                    }}
                    className="!min-h-0 !border-0 !p-0 text-xs"
                  />
                  <p className="text-[11px] text-muted">{t("photoHint")}</p>
                </div>
                {uploading ? <p className="text-xs text-muted"><Loader2 className="inline size-3 animate-spin" /> {tc("sending")}</p> : null}
                {config.photoUrl ? <img src={config.photoUrl} alt={t("photo")} className="h-28 w-full rounded-lg object-cover" /> : null}

                <div className="rounded-xl border border-line bg-card p-3">
                  <p className="flex items-center gap-2 text-xs font-semibold text-ink">
                    <Camera className="size-4 text-cobalt" aria-hidden="true" />
                    {t("aiRender")}
                  </p>
                  <p className="mt-1 text-[11px] text-muted">{featureAiRender ? t("createHd") : t("aiUnavailable")}</p>
                </div>

                <div className="grid gap-2">
                  <button type="button" onClick={() => void saveDesign()} disabled={saving} className="btn btn-primary btn-sm">
                    {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                    {t("saveDesign")}
                  </button>
                  <button type="button" onClick={() => void createHd()} disabled={rendering} className="btn btn-ghost btn-sm">
                    {rendering ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
                    {t("createHd")}
                  </button>
                  <button type="button" onClick={() => void sendForQuote()} className="btn btn-cta btn-sm">
                    {t("sendQuote")}
                  </button>
                  <button type="button" onClick={() => void copyShareLink()} className="btn btn-ghost btn-sm">
                    <Share2 className="size-4" />
                    {t("copyLink")}
                  </button>
                </div>

                {token ? (
                  <a href={`${locale === "ur" ? "/ur" : ""}/design/s/${token}`} className="text-xs font-semibold text-cobalt underline">
                    {t("openSaved")}
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </aside>

        <div className="order-1 lg:order-2">
          <div className="relative h-[420px] overflow-hidden rounded-[26px] border border-line bg-cobalt-deep shadow-[0_30px_80px_-40px_rgba(21,47,104,0.7)] sm:h-[500px] lg:h-[640px]">
            <Image
              src={roomPoster(config.room.type)}
              alt=""
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 720px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#08122b]/80 via-[#08122b]/10 to-[#08122b]/25" />

            {view === "photo" ? (
              <PhotoPreview
                title={t("photoTitle")}
                note={t("photoNote")}
                fullLabel={t("photoFull")}
                fallback={t("photoLoungeOnly")}
                src={
                  config.room.type === "lounge"
                    ? "/illustrations/photo-lounge.jpg"
                    : config.room.type === "bedroom"
                      ? "/illustrations/photo-bedroom.jpg"
                      : config.room.type === "kitchen"
                        ? "/illustrations/photo-kitchen.jpg"
                        : null
                }
                styleName={
                  (() => {
                    const active = styles.find((style) => style.slug === config.style.preset);
                    return active ? pick(locale, active.nameEn, active.nameUr) : config.style.preset;
                  })()
                }
              />
            ) : webgl === false ? (
              <div className="absolute inset-0 grid place-items-center bg-bg/80 p-6 text-center backdrop-blur-sm">
                <div className="max-w-sm rounded-2xl bg-bg/95 p-5 shadow-xl">
                  <Box className="mx-auto size-8 text-cobalt" aria-hidden="true" />
                  <p className="mt-3 text-sm font-semibold text-ink">3D view is not available on this device</p>
                  <p className="mt-1 text-xs text-muted">{t("webglUnavailable")}</p>
                </div>
              </div>
            ) : webgl === true ? (
              <>
                <div
                  className={cn(
                    "absolute inset-0 transition-opacity duration-700",
                    sceneReady || canvasFailed ? "opacity-100" : "opacity-0",
                  )}
                >
                  <CanvasErrorBoundary
                    onError={() => setCanvasFailed(true)}
                    fallback={
                      <div className="grid h-full place-items-center bg-cobalt-deep/70 p-6 text-center backdrop-blur-sm">
                        <div className="max-w-sm rounded-2xl bg-bg/95 p-5 shadow-xl">
                          <Box className="mx-auto size-8 text-cobalt" aria-hidden="true" />
                          <p className="mt-3 text-sm font-semibold text-ink">The 3D view could not start</p>
                          <p className="mt-1 text-xs text-muted">
                            You can still use the live price, bill of quantities and quote below.
                          </p>
                        </div>
                      </div>
                    }
                  >
                    <RoomCanvas
                      config={config}
                      selectedId={selectedId}
                      view={view}
                      onSelect={setSelectedId}
                      onReady={() => setSceneReady(true)}
                      onMove={(id, x, z) => updatePlacement(id, { x, z })}
                      clampPoint={(id, x, z) => {
                        const item = config.furniture.find((row) => row.id === id);
                        const def = item ? CATALOGUE_BY_ID[item.catalogueId] : null;
                        if (!item || !def) return { x, z };
                        return clampPlacement(config, def, x, z, item.rotation, item.scale);
                      }}
                      isValid={(id, x, z) => {
                        const item = config.furniture.find((row) => row.id === id);
                        return item ? canPlace(config, item, x, z) : false;
                      }}
                    />
                  </CanvasErrorBoundary>
                </div>
                {!sceneReady && !canvasFailed ? (
                  <div className="pointer-events-none absolute inset-0 grid place-items-center bg-cobalt-deep/25 backdrop-blur-[2px]">
                    <div className="rounded-2xl border border-white/20 bg-white/95 px-5 py-4 text-center shadow-2xl">
                      <Loader2 className="mx-auto size-5 animate-spin text-cobalt" aria-hidden="true" />
                      <p className="mt-2 text-sm font-semibold text-ink">{t("loading3d")}</p>
                      <p className="mt-1 text-[11px] text-muted">Building your room in 3D</p>
                    </div>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="absolute inset-0 grid place-items-center bg-cobalt-deep/20 backdrop-blur-[2px]">
                <div className="rounded-2xl border border-white/20 bg-white/95 px-5 py-4 text-center shadow-2xl">
                  <Loader2 className="mx-auto size-5 animate-spin text-cobalt" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold text-ink">{t("loading3d")}</p>
                  <p className="mt-1 text-[11px] text-muted">Checking your device</p>
                </div>
              </div>
            )}

            {view !== "photo" ? (
              <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
                <span className="rounded-full bg-black/35 px-3 py-1.5 text-[10px] font-semibold text-white ring-1 ring-white/20 backdrop-blur-md">
                  {view === "top" ? t("viewTop") : view === "walk" ? t("walkMode") : t("view3d")}
                </span>
                <span className="rounded-full bg-black/35 px-3 py-1.5 text-[10px] font-semibold text-white/85 ring-1 ring-white/20 backdrop-blur-md">
                  {t("renderNote")}
                </span>
              </div>
            ) : null}

            {selected && selectedDef ? (
              <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-1.5 bg-gradient-to-t from-black/55 to-transparent p-3">
                <span className="me-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-ink">
                  {pick(locale, selectedDef.labelEn, selectedDef.labelUr)}
                </span>
                <button type="button" onClick={() => updatePlacement(selected.id, { rotation: (selected.rotation + 90) % 360 })} className="btn btn-sm bg-white/95 text-ink" title={t("rotate")}>
                  <RotateCw className="size-4" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => updatePlacement(selected.id, { scale: Math.min(1.4, selected.scale + 0.1) })} className="btn btn-sm bg-white/95 text-ink" title={t("resize")}>
                  <Plus className="size-4" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => updatePlacement(selected.id, { scale: Math.max(0.6, selected.scale - 0.1) })} className="btn btn-sm bg-white/95 text-ink" title={t("resize")}>
                  <Minus className="size-4" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => updatePlacement(selected.id, { x: selected.x + 0.5 })} className="btn btn-sm bg-white/95 text-ink" title={t("move")}>
                  <Move className="size-4" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => removePlacement(selected.id)} className="btn btn-sm bg-pomegranate text-white" title={t("delete")}>
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
          <p className="mt-2 text-[11px] text-muted">{t("mobileHint")}</p>
          {message ? <p className="mt-2 rounded-lg bg-turquoise/10 px-3 py-2 text-xs font-semibold text-ink" role="status">{message}</p> : null}
        </div>

        <aside className="order-2 space-y-3 lg:order-3 lg:sticky lg:top-24 lg:self-start">
          <div className="relative overflow-hidden rounded-[22px] bg-cobalt-deep p-5 text-white shadow-[0_24px_60px_-30px_rgba(21,47,104,0.8)]">
            <div className="pointer-events-none absolute -right-12 -top-12 size-44 rounded-full bg-turquoise/20 blur-3xl" />
            <div className="relative">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/55">{t("livePrice")}</p>
                <span className="inline-flex items-center gap-1 rounded-full bg-turquoise/15 px-2 py-1 text-[10px] font-semibold text-turquoise">
                  <Sparkles className="size-3" aria-hidden="true" />
                  Live
                </span>
              </div>
              <p className="mt-2 font-display text-[2.5rem] leading-none text-white tabular">{formatRs(quote.total)}</p>
              <p className="mt-1 text-[11px] text-white/55">{t("priceNote")}</p>

              <dl className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between"><dt className="text-white/55">{t("execution")}</dt><dd className="tabular text-white/90">{formatRs(quote.executionCost)}</dd></div>
                <div className="flex justify-between"><dt className="text-white/55">{t("designFee")}</dt><dd className="tabular text-white/90">{formatRs(quote.designFee)}</dd></div>
                <div className="flex justify-between"><dt className="text-white/55">{t("pmFee")}</dt><dd className="tabular text-white/90">{formatRs(quote.pmFee)}</dd></div>
                <div className="flex justify-between"><dt className="text-white/55">{t("addOns")}</dt><dd className="tabular text-white/90">{formatRs(quote.addOns)}</dd></div>
              </dl>

              <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
                <div>
                  <p className="text-white/55">{t("guaranteedDays")}</p>
                  <p className="font-display text-lg text-white">{quote.guaranteedDays || "—"}</p>
                </div>
                <div>
                  <p className="text-white/55">{t("costPerSqft")}</p>
                  <p className="font-display text-lg text-white">{formatRs(quote.costPerSqft)}</p>
                </div>
              </div>

              <div className="mt-4 grid gap-2">
                <button type="button" onClick={() => void saveDesign()} disabled={saving} className="btn btn-sm bg-white text-cobalt-deep hover:bg-white/90">
                  {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                  {t("saveDesign")}
                </button>
                <button type="button" onClick={() => void sendForQuote()} className="btn btn-cta btn-sm">{t("sendQuote")}</button>
              </div>
            </div>
          </div>

          <div className="rounded-[22px] border border-line bg-card/70 p-4">
            <button type="button" onClick={() => setBomOpen((open) => !open)} className="flex w-full items-center justify-between text-sm font-semibold">
              <span className="inline-flex items-center gap-2"><Box className="size-4 text-cobalt" />{t("billOfQuantities")}</span>
              <span className="text-xs text-muted">{config.furniture.length}</span>
            </button>
            {bomOpen ? (
              <div className="mt-3 space-y-2">
                {config.furniture.length === 0 ? <p className="text-xs text-muted">{t("noItems")}</p> : null}
                {[...new Set(config.furniture.map((item) => item.catalogueId))].map((catalogueId) => {
                  const def = CATALOGUE_BY_ID[catalogueId];
                  const qty = config.furniture.filter((item) => item.catalogueId === catalogueId).length;
                  if (!def) return null;
                  return (
                    <div key={catalogueId} className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-muted">{pick(locale, def.labelEn, def.labelUr)} × {qty}</span>
                      <span className="tabular">{formatRs(def.price * qty)}</span>
                    </div>
                  );
                })}
                <p className="border-t border-line pt-2 text-[10px] text-muted">{t("indicative")}</p>
              </div>
            ) : null}
          </div>

          <div className="rounded-[22px] border border-pomegranate/15 bg-pomegranate/5 p-4">
            <p className="flex items-start gap-2 text-xs text-muted">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-pomegranate" aria-hidden="true" />
              {t("noOverlap")}
            </p>
            <p className="mt-2 text-[10px] text-muted">{t("bomNote")}</p>
          </div>
        </aside>
        </div>
      </div>
    </div>
  );
}
