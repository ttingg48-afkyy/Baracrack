
"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent } from "react";
import "./BaraMascot.css";

type PartKey =
  | "head"
  | "body"
  | "arm-left"
  | "arm-right"
  | "leg-left"
  | "leg-right";

type Part = {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  locked: boolean;
};

type Layout = Record<PartKey, Part>;
type SliderField = "x" | "y" | "w" | "h" | "r";

const EVENT_NAME = "bara-mascot-layout-updated";
const MAX_VALUE = Number.MAX_SAFE_INTEGER;
const MIN_SIZE = 0.1;
const CENTER = 50;

const DEFAULT_LAYOUT: Layout = {
  head: { x: 20, y: 10, w: 60, h: 40, r: 0, locked: false },
  body: { x: 23, y: 35, w: 54, h: 45, r: 0, locked: false },
  "arm-left": { x: 0, y: 53, w: 32, h: 34, r: 0, locked: false },
  "arm-right": { x: 68, y: 47, w: 32, h: 34, r: 0, locked: false },
  "leg-left": { x: 27, y: 67, w: 25, h: 25, r: 0, locked: false },
  "leg-right": { x: 48, y: 67, w: 25, h: 25, r: 0, locked: false },
};

const PARTS: {
  id: PartKey;
  label: string;
  src: string;
}[] = [
  { id: "head", label: "KEPALA", src: "/mascot/kepala.png" },
  { id: "body", label: "BADAN", src: "/mascot/badan.png" },
  { id: "arm-left", label: "TANGAN KIRI", src: "/mascot/tangankiri.png" },
  { id: "arm-right", label: "TANGAN KANAN", src: "/mascot/tangankanan.png" },
  { id: "leg-left", label: "KAKI KIRI", src: "/mascot/kakikiri.png" },
  { id: "leg-right", label: "KAKI KANAN", src: "/mascot/kakikanan.png" },
];

const SLIDERS: {
  label: string;
  field: SliderField;
}[] = [
  { label: "POSISI X", field: "x" },
  { label: "POSISI Y", field: "y" },
  { label: "LEBAR", field: "w" },
  { label: "TINGGI", field: "h" },
  { label: "ROTASI", field: "r" },
];

function safeNumber(value: unknown, fallback: number) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function normalizeLayout(data: any): Layout {
  const result = { ...DEFAULT_LAYOUT };

  if (!data || typeof data !== "object") return result;

  for (const part of PARTS) {
    const saved = data[part.id];

    if (!saved || typeof saved !== "object") continue;

    result[part.id] = {
      x: safeNumber(saved.x, result[part.id].x),
      y: safeNumber(saved.y, result[part.id].y),
      w: Math.max(MIN_SIZE, safeNumber(saved.w, result[part.id].w)),
      h: Math.max(MIN_SIZE, safeNumber(saved.h, result[part.id].h)),
      r: safeNumber(saved.r, 0),
      locked: Boolean(saved.locked),
    };
  }

  return result;
}

export default function BaraMascot({
  editorMode = false,
}: {
  editorMode?: boolean;
}) {
  const [layout, setLayout] = useState<Layout>(DEFAULT_LAYOUT);
  const [canEdit, setCanEdit] = useState(false);
  const [selected, setSelected] = useState<PartKey>("body");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("MEMUAT KARAKTER");

  const [sliderPositions, setSliderPositions] = useState<
    Record<SliderField, number>
  >({
    x: CENTER,
    y: CENTER,
    w: CENTER,
    h: CENTER,
    r: CENTER,
  });

  const sliderPrevious = useRef<Record<SliderField, number>>({
    x: CENTER,
    y: CENTER,
    w: CENTER,
    h: CENTER,
    r: CENTER,
  });

  const dragRef = useRef<{
    id: PartKey;
    pointerId: number;
    startX: number;
    startY: number;
    pointerX: number;
    pointerY: number;
    width: number;
    height: number;
  } | null>(null);

  // Memuat layout dari database dan mendengarkan perubahan
  // dari komponen BaraMascot lain yang sedang terbuka.
  useEffect(() => {
    let active = true;

    async function loadLayout() {
      try {
        const response = await fetch("/api/mascot-layout", {
          credentials: "same-origin",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Gagal memuat karakter.");
        }

        if (!active) return;

        setLayout(normalizeLayout(data.layout));
        setCanEdit(Boolean(data.canEdit));
        setStatus("KARAKTER SIAP");
      } catch (error: unknown) {
        if (!active) return;

        setStatus(
          error instanceof Error ? error.message : "Gagal memuat karakter."
        );
      }
    }

    function receiveUpdatedLayout(event: Event) {
      const customEvent = event as CustomEvent;

      if (!customEvent.detail || !active) return;

      setLayout(normalizeLayout(customEvent.detail));
    }

    window.addEventListener(EVENT_NAME, receiveUpdatedLayout);

    void loadLayout();

    return () => {
      active = false;
      window.removeEventListener(EVENT_NAME, receiveUpdatedLayout);
    };
  }, []);

  function publishLayout(nextLayout: Layout) {
    window.dispatchEvent(
      new CustomEvent(EVENT_NAME, {
        detail: nextLayout,
      })
    );
  }

  function updatePart(id: PartKey, patch: Partial<Part>) {
    setLayout((old) => ({
      ...old,
      [id]: {
        ...old[id],
        ...patch,
      },
    }));
  }

  function resetSliderPositions() {
    const center = {
      x: CENTER,
      y: CENTER,
      w: CENTER,
      h: CENTER,
      r: CENTER,
    };

    sliderPrevious.current = center;
    setSliderPositions(center);
  }

  function selectPart(id: PartKey) {
    setSelected(id);
    resetSliderPositions();
  }

  function startDrag(
    event: PointerEvent<HTMLImageElement>,
    id: PartKey
  ) {
    if (!editorMode || !canEdit || layout[id].locked) return;

    event.preventDefault();
    event.stopPropagation();

    const stage = event.currentTarget.parentElement;
    if (!stage) return;

    const rect = stage.getBoundingClientRect();

    selectPart(id);

    dragRef.current = {
      id,
      pointerId: event.pointerId,
      startX: layout[id].x,
      startY: layout[id].y,
      pointerX: event.clientX,
      pointerY: event.clientY,
      width: rect.width || 1,
      height: rect.height || 1,
    };

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {}
  }

  function moveDrag(event: PointerEvent<HTMLImageElement>) {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    event.preventDefault();

    const dx =
      ((event.clientX - drag.pointerX) / drag.width) * 100;

    const dy =
      ((event.clientY - drag.pointerY) / drag.height) * 100;

    updatePart(drag.id, {
      x: drag.startX + dx,
      y: drag.startY + dy,
    });
  }

  function endDrag(event: PointerEvent<HTMLImageElement>) {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
    }
  }

  function changeSlider(field: SliderField, rawValue: string) {
    const nextPosition = Number(rawValue);
    const previousPosition = sliderPrevious.current[field];
    const difference = nextPosition - previousPosition;

    if (!Number.isFinite(difference) || difference === 0) return;

    sliderPrevious.current[field] = nextPosition;

    setSliderPositions((old) => ({
      ...old,
      [field]: nextPosition,
    }));

    setLayout((old) => {
      const current = old[selected];
      let nextValue = current[field] + difference;

      if (field === "w" || field === "h") {
        nextValue = Math.max(
          MIN_SIZE,
          Math.min(MAX_VALUE, nextValue)
        );
      }

      return {
        ...old,
        [selected]: {
          ...current,
          [field]: nextValue,
        },
      };
    });
  }

  function resetOneSlider(field: SliderField) {
    sliderPrevious.current[field] = CENTER;

    setSliderPositions((old) => ({
      ...old,
      [field]: CENTER,
    }));
  }

  function togglePair(left: PartKey, right: PartKey) {
    const shouldLock = !(
      layout[left].locked && layout[right].locked
    );

    setLayout((old) => ({
      ...old,
      [left]: { ...old[left], locked: shouldLock },
      [right]: { ...old[right], locked: shouldLock },
    }));
  }

  async function saveNow() {
    if (saving || !canEdit) return;

    setSaving(true);
    setStatus("MENYIMPAN...");

    try {
      const response = await fetch("/api/mascot-layout", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ layout }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Gagal menyimpan.");
      }

      // Gunakan layout hasil server, bukan hanya state lokal.
      const savedLayout = normalizeLayout(data.layout || layout);

      setLayout(savedLayout);

      // INI YANG MEMBUAT PREVIEW LAIN LANGSUNG BERUBAH.
      publishLayout(savedLayout);

      setStatus("BERHASIL DISIMPAN ✓");
    } catch (error: unknown) {
      setStatus(
        error instanceof Error ? error.message : "GAGAL MENYIMPAN"
      );
    } finally {
      setSaving(false);
    }
  }

  const current = layout[selected];

  return (
    <div className="bara-mascot-root">
      <div
        className={`bara-character ${
          editorMode && canEdit ? "is-editing" : "is-animated"
        }`}
      >
        {PARTS.map((part) => {
          const p = layout[part.id];

          const partStyle = {
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: `${p.w}%`,
            height: `${p.h}%`,
            zIndex:
              part.id === "head"
                ? 6
                : part.id === "body"
                ? 5
                : part.id.startsWith("arm")
                ? 4
                : 3,
            pointerEvents:
              editorMode && canEdit ? "auto" : "none",
            touchAction:
              editorMode && canEdit ? "none" : "auto",
            cursor: p.locked ? "not-allowed" : "grab",
            "--bara-rotation": `${p.r}deg`,
          } as CSSProperties;

          return (
            <img
              key={part.id}
              src={part.src}
              alt={part.label}
              draggable={false}
              onPointerDown={(event) => startDrag(event, part.id)}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onClick={() => {
                if (editorMode && canEdit) selectPart(part.id);
              }}
              className={[
                "bara-part",
                `bara-${part.id}`,
                editorMode && selected === part.id
                  ? "bara-selected"
                  : "",
                editorMode && p.locked ? "bara-locked" : "",
              ].join(" ")}
              style={partStyle}
            />
          );
        })}
      </div>

      {editorMode && (
        <div className="bara-admin-editor">
          {!canEdit ? (
            <div className="bara-editor-panel">
              <strong>AKSES EDITOR DITOLAK</strong>
              <p className="bara-editor-help">
                Buka JSON panel dan masukkan PIN admin terlebih dahulu.
              </p>
              <small>{status}</small>
            </div>
          ) : (
            <div className="bara-editor-panel">
              <div className="bara-editor-heading">
                <strong>✦ EDITOR KARAKTER</strong>
                <small>{saving ? "MENYIMPAN..." : status}</small>
              </div>

              <p className="bara-editor-help">
                Pilih bagian karakter. Geser untuk memindahkan.
                Slider mengubah nilai satu angka setiap langkah.
                Rotasi bisa positif maupun negatif.
              </p>

              <div className="bara-part-list">
                {PARTS.map((part) => (
                  <button
                    key={part.id}
                    type="button"
                    className={selected === part.id ? "chosen" : ""}
                    onClick={() => selectPart(part.id)}
                  >
                    {part.label}
                    {layout[part.id].locked ? " 🔒" : ""}
                  </button>
                ))}
              </div>

              <div className="bara-editor-controls">
                {SLIDERS.map(({ label, field }) => (
                  <label key={field}>
                    <span className="bara-control-label">{label}</span>

                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      value={sliderPositions[field]}
                      disabled={current.locked}
                      onChange={(event) =>
                        changeSlider(field, event.target.value)
                      }
                      onPointerUp={() => resetOneSlider(field)}
                      onPointerCancel={() => resetOneSlider(field)}
                      onBlur={() => resetOneSlider(field)}
                      aria-label={label}
                    />

                    <span className="bara-control-value">
                      {Math.round(current[field]).toLocaleString("en-US")}
                      {field === "r" ? "°" : ""}
                    </span>
                  </label>
                ))}
              </div>

              <div className="bara-editor-actions">
                <button
                  type="button"
                  onClick={() =>
                    updatePart(selected, {
                      locked: !current.locked,
                    })
                  }
                >
                  {current.locked
                    ? "BUKA KUNCI BAGIAN"
                    : "KUNCI BAGIAN"}
                </button>

                <button
                  type="button"
                  onClick={() => togglePair("arm-left", "arm-right")}
                >
                  {layout["arm-left"].locked &&
                  layout["arm-right"].locked
                    ? "BUKA KUNCI TANGAN"
                    : "KUNCI KEDUA TANGAN"}
                </button>

                <button
                  type="button"
                  onClick={() => togglePair("leg-left", "leg-right")}
                >
                  {layout["leg-left"].locked &&
                  layout["leg-right"].locked
                    ? "BUKA KUNCI KAKI"
                    : "KUNCI KEDUA KAKI"}
                </button>

                <button
                  type="button"
                  className="bara-reset"
                  onClick={() => {
                    if (confirm("Reset semua posisi karakter?")) {
                      setLayout(DEFAULT_LAYOUT);
                      resetSliderPositions();
                      setStatus("POSISI DI-RESET");
                    }
                  }}
                >
                  RESET POSISI
                </button>

                <button
                  type="button"
                  className="bara-save-now"
                  disabled={saving}
                  onClick={() => void saveNow()}
                >
                  {saving ? "MENYIMPAN..." : "SIMPAN PERUBAHAN ✓"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
  
