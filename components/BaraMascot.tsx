
"use client";

import { useEffect, useRef, useState } from "react";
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
  locked: boolean;
};

type Layout = Record<PartKey, Part>;

const MAX_VALUE = 1999992828;

const DEFAULT_LAYOUT: Layout = {
  head: { x: 20, y: 10, w: 60, h: 40, locked: false },
  body: { x: 23, y: 35, w: 54, h: 45, locked: false },
  "arm-left": { x: 0, y: 53, w: 32, h: 34, locked: false },
  "arm-right": { x: 68, y: 47, w: 32, h: 34, locked: false },
  "leg-left": { x: 27, y: 67, w: 25, h: 25, locked: false },
  "leg-right": { x: 48, y: 67, w: 25, h: 25, locked: false },
};

const PARTS: { id: PartKey; label: string; src: string }[] = [
  { id: "head", label: "KEPALA", src: "/mascot/kepala.png" },
  { id: "body", label: "BADAN", src: "/mascot/badan.png" },
  { id: "arm-left", label: "TANGAN KIRI", src: "/mascot/tangankiri.png" },
  { id: "arm-right", label: "TANGAN KANAN", src: "/mascot/tangankanan.png" },
  { id: "leg-left", label: "KAKI KIRI", src: "/mascot/kakikiri.png" },
  { id: "leg-right", label: "KAKI KANAN", src: "/mascot/kakikanan.png" },
];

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

  useEffect(() => {
    let active = true;

    async function load() {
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

        setLayout(data.layout || DEFAULT_LAYOUT);
        setCanEdit(Boolean(data.canEdit));
        setStatus("KARAKTER SIAP");
      } catch (error: any) {
        if (active) {
          setStatus(error.message || "Gagal memuat karakter.");
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  function updatePart(id: PartKey, patch: Partial<Part>) {
    setLayout((old) => ({
      ...old,
      [id]: { ...old[id], ...patch },
    }));
  }

  function startDrag(
    event: React.PointerEvent<HTMLImageElement>,
    id: PartKey
  ) {
    if (!editorMode || !canEdit || layout[id].locked) return;

    event.preventDefault();
    event.stopPropagation();

    const stage = event.currentTarget.parentElement;
    if (!stage) return;

    const rect = stage.getBoundingClientRect();

    setSelected(id);

    dragRef.current = {
      id,
      pointerId: event.pointerId,
      startX: layout[id].x,
      startY: layout[id].y,
      pointerX: event.clientX,
      pointerY: event.clientY,
      width: rect.width,
      height: rect.height,
    };

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture tidak tersedia.
    }
  }

  function moveDrag(event: React.PointerEvent<HTMLImageElement>) {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    event.preventDefault();

    const dx = ((event.clientX - drag.pointerX) / drag.width) * 100;
    const dy = ((event.clientY - drag.pointerY) / drag.height) * 100;

    updatePart(drag.id, {
      x: Math.max(0, Math.min(MAX_VALUE, drag.startX + dx)),
      y: Math.max(0, Math.min(MAX_VALUE, drag.startY + dy)),
    });
  }

  function endDrag(event: React.PointerEvent<HTMLImageElement>) {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
    }
  }

  function changeSlider(
    field: "x" | "y" | "w" | "h",
    value: string
  ) {
    const number = Number(value);

    if (!Number.isFinite(number)) return;

    updatePart(selected, {
      [field]: Math.max(0, Math.min(MAX_VALUE, number)),
    });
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

      setStatus("BERHASIL DISIMPAN ✓");
    } catch (error: any) {
      setStatus(error.message || "GAGAL MENYIMPAN");
    } finally {
      setSaving(false);
    }
  }

  const current = layout[selected];

  return (
    <div className="bara-mascot-root">
      {/* CHARACTER PREVIEW */}
      <div
        className={`bara-character ${
          editorMode && canEdit ? "is-editing" : ""
        }`}
      >
        {PARTS.map((part) => {
          const p = layout[part.id];

          return (
            <img
              key={part.id}
              src={part.src}
              alt={part.label}
              draggable={false}
              onPointerDown={(event) =>
                startDrag(event, part.id)
              }
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onClick={() => {
                if (editorMode && canEdit) {
                  setSelected(part.id);
                }
              }}
              className={[
                "bara-part",
                editorMode && canEdit && selected === part.id
                  ? "bara-selected"
                  : "",
                editorMode && p.locked ? "bara-locked" : "",
              ].join(" ")}
              style={{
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
              }}
            />
          );
        })}
      </div>

      {/* ADMIN EDITOR - ONLY IN JSON PANEL */}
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
                <small>
                  {saving ? "MENYIMPAN..." : status}
                </small>
              </div>

              <p className="bara-editor-help">
                Ketuk bagian untuk memilih. Geser langsung dengan jari
                untuk memindahkan. Slider mengatur posisi dan ukuran.
              </p>

              {/* SELECT PART */}
              <div className="bara-part-list">
                {PARTS.map((part) => (
                  <button
                    key={part.id}
                    className={
                      selected === part.id ? "chosen" : ""
                    }
                    onClick={() => setSelected(part.id)}
                  >
                    {part.label}
                    {layout[part.id].locked ? " 🔒" : ""}
                  </button>
                ))}
              </div>

              {/* SLIDERS */}
              <div className="bara-editor-controls">
                {(
                  [
                    ["POSISI X", "x"],
                    ["POSISI Y", "y"],
                    ["LEBAR", "w"],
                    ["TINGGI", "h"],
                  ] as const
                ).map(([label, field]) => (
                  <label key={field}>
                    <span className="bara-control-label">
                      {label}
                    </span>

                    <input
                      type="range"
                      min="0"
                      max={MAX_VALUE}
                      step="1"
                      value={current[field]}
                      disabled={current.locked}
                      onChange={(event) =>
                        changeSlider(field, event.target.value)
                      }
                    />

                    <span className="bara-control-value">
                      {Math.round(current[field]).toLocaleString("en-US")}
                    </span>
                  </label>
                ))}
              </div>

              {/* ACTION BUTTONS */}
              <div className="bara-editor-actions">
                <button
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
                  onClick={() =>
                    togglePair("arm-left", "arm-right")
                  }
                >
                  {layout["arm-left"].locked &&
                  layout["arm-right"].locked
                    ? "BUKA KUNCI TANGAN"
                    : "KUNCI KEDUA TANGAN"}
                </button>

                <button
                  onClick={() =>
                    togglePair("leg-left", "leg-right")
                  }
                >
                  {layout["leg-left"].locked &&
                  layout["leg-right"].locked
                    ? "BUKA KUNCI KAKI"
                    : "KUNCI KEDUA KAKI"}
                </button>

                <button
                  className="bara-reset"
                  onClick={() => {
                    if (confirm("Reset semua posisi karakter?")) {
                      setLayout(DEFAULT_LAYOUT);
                      setStatus("POSISI DI-RESET");
                    }
                  }}
                >
                  RESET POSISI
                </button>

                <button
                  className="bara-save-now"
                  disabled={saving}
                  onClick={() => void saveNow()}
                >
                  {saving
                    ? "MENYIMPAN..."
                    : "SIMPAN PERUBAHAN ✓"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
                      }
      
