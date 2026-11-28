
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

export default function BaraMascot() {
  const [layout, setLayout] = useState<Layout>(DEFAULT_LAYOUT);
  const [canEdit, setCanEdit] = useState(false);
  const [selected, setSelected] = useState<PartKey>("body");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("MEMUAT...");
  const stageRef = useRef<HTMLDivElement>(null);

  const dragRef = useRef<{
    id: PartKey;
    pointerX: number;
    pointerY: number;
    startX: number;
    startY: number;
  } | null>(null);

  useEffect(() => {
    let active = true;

    fetch("/api/mascot-layout", {
      credentials: "same-origin",
      cache: "no-store",
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Gagal memuat.");

        if (!active) return;

        setLayout(data.layout || DEFAULT_LAYOUT);
        setCanEdit(Boolean(data.canEdit));
        setStatus("KARAKTER SIAP");
      })
      .catch((error) => {
        if (active) setStatus(error.message || "Gagal memuat.");
      });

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

  function startDrag(event: React.PointerEvent, id: PartKey) {
    if (!canEdit || layout[id].locked) return;

    event.preventDefault();
    event.stopPropagation();
    setSelected(id);

    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;

    dragRef.current = {
      id,
      pointerX: event.clientX,
      pointerY: event.clientY,
      startX: layout[id].x,
      startY: layout[id].y,
    };

    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  function moveDrag(event: React.PointerEvent) {
    const drag = dragRef.current;
    const rect = stageRef.current?.getBoundingClientRect();

    if (!drag || !rect) return;

    const dx = ((event.clientX - drag.pointerX) / rect.width) * 100;
    const dy = ((event.clientY - drag.pointerY) / rect.height) * 100;

    updatePart(drag.id, {
      x: Math.max(-50, Math.min(150, drag.startX + dx)),
      y: Math.max(-50, Math.min(150, drag.startY + dy)),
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
        headers: { "Content-Type": "application/json" },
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
      <div
        ref={stageRef}
        className="bara-character is-editing"
        onPointerMove={moveDrag}
        onPointerUp={() => {
          dragRef.current = null;
        }}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
      >
        {PARTS.map((part) => {
          const p = layout[part.id];

          return (
            <img
              key={part.id}
              src={part.src}
              alt={part.label}
              draggable={false}
              onPointerDown={(event) => startDrag(event, part.id)}
              onClick={() => setSelected(part.id)}
              className={[
                "bara-part",
                selected === part.id ? "bara-selected" : "",
                p.locked ? "bara-locked" : "",
              ].join(" ")}
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: `${p.w}%`,
                height: `${p.h}%`,
                zIndex: part.id === "head" ? 6 :
                  part.id === "body" ? 5 :
                  part.id.startsWith("arm") ? 4 : 3,
                pointerEvents: "auto",
                touchAction: "none",
                cursor: p.locked ? "not-allowed" : "grab",
              }}
            />
          );
        })}
      </div>

      {canEdit && (
        <div className="bara-admin-editor">
          <div className="bara-editor-panel">
            <div className="bara-editor-heading">
              <strong>✦ EDITOR KARAKTER</strong>
              <small>{status}</small>
            </div>

            <p className="bara-editor-help">
              Ketuk bagian karakter untuk memilih. Geser langsung
              untuk memindahkan bagian tersebut.
            </p>

            <div className="bara-part-list">
              {PARTS.map((part) => (
                <button
                  key={part.id}
                  className={selected === part.id ? "chosen" : ""}
                  onClick={() => setSelected(part.id)}
                >
                  {part.label}
                  {layout[part.id].locked ? " 🔒" : ""}
                </button>
              ))}
            </div>

            <div className="bara-editor-controls">
              <label>
                POSISI X
                <input
                  type="range"
                  min="-20"
                  max="120"
                  value={current.x}
                  disabled={current.locked}
                  onChange={(e) =>
                    updatePart(selected, { x: Number(e.target.value) })
                  }
                />
                <span>{Math.round(current.x)}%</span>
              </label>

              <label>
                POSISI Y
                <input
                  type="range"
                  min="-20"
                  max="120"
                  value={current.y}
                  disabled={current.locked}
                  onChange={(e) =>
                    updatePart(selected, { y: Number(e.target.value) })
                  }
                />
                <span>{Math.round(current.y)}%</span>
              </label>

              <label>
                LEBAR
                <input
                  type="range"
                  min="5"
                  max="120"
                  value={current.w}
                  disabled={current.locked}
                  onChange={(e) =>
                    updatePart(selected, { w: Number(e.target.value) })
                  }
                />
                <span>{Math.round(current.w)}%</span>
              </label>

              <label>
                TINGGI
                <input
                  type="range"
                  min="5"
                  max="120"
                  value={current.h}
                  disabled={current.locked}
                  onChange={(e) =>
                    updatePart(selected, { h: Number(e.target.value) })
                  }
                />
                <span>{Math.round(current.h)}%</span>
              </label>
            </div>

            <div className="bara-editor-actions">
              <button
                onClick={() =>
                  updatePart(selected, { locked: !current.locked })
                }
              >
                {current.locked ? "BUKA KUNCI" : "KUNCI BAGIAN"}
              </button>

              <button
                onClick={() => togglePair("arm-left", "arm-right")}
              >
                KUNCI / BUKA TANGAN
              </button>

              <button
                onClick={() => togglePair("leg-left", "leg-right")}
              >
                KUNCI / BUKA KAKI
              </button>

              <button
                className="bara-reset"
                onClick={() => {
                  if (confirm("Reset semua posisi karakter?")) {
                    setLayout(DEFAULT_LAYOUT);
                  }
                }}
              >
                RESET
              </button>

              <button
                className="bara-save-now"
                disabled={saving}
                onClick={() => void saveNow()}
              >
                {saving ? "MENYIMPAN..." : "SIMPAN & KUNCI ✓"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
