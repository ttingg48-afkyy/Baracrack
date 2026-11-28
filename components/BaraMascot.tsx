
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
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<PartKey>("body");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("Memuat karakter...");
  const [ready, setReady] = useState(false);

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
      } finally {
        if (active) setReady(true);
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

  function beginDrag(event: React.PointerEvent, id: PartKey) {
    if (!editing || !canEdit || layout[id].locked) return;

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

  function endDrag() {
    dragRef.current = null;
  }

  function togglePair(left: PartKey, right: PartKey) {
    const lock = !(layout[left].locked && layout[right].locked);

    setLayout((old) => ({
      ...old,
      [left]: { ...old[left], locked: lock },
      [right]: { ...old[right], locked: lock },
    }));
  }

  async function saveNow() {
    if (saving) return;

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

      setStatus("TERSIMPAN ✓");
      setEditing(false);
    } catch (error: any) {
      setStatus(error.message || "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  const selectedPart = layout[selected];

  return (
    <div className="bara-mascot-root">
      <div
        ref={stageRef}
        className={`bara-character ${editing ? "is-editing" : ""}`}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {PARTS.map((part) => {
          const p = layout[part.id];

          return (
            <img
              key={part.id}
              src={part.src}
              alt={part.label}
              draggable={false}
              onPointerDown={(event) => beginDrag(event, part.id)}
              onClick={() => {
                if (editing && canEdit) setSelected(part.id);
              }}
              className={[
                "bara-part",
                `bara-${part.id}`,
                editing && canEdit ? "bara-editable" : "",
                selected === part.id && editing ? "bara-selected" : "",
                p.locked ? "bara-locked" : "",
              ].join(" ")}
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: `${p.w}%`,
                height: `${p.h}%`,
                zIndex:
                  part.id === "head" ? 6 :
                  part.id === "body" ? 5 :
                  part.id.startsWith("arm") ? 4 : 3,
              }}
            />
          );
        })}
      </div>

      {canEdit && (
        <div className="bara-admin-editor">
          <button
            className="bara-editor-toggle"
            onClick={() => setEditing((value) => !value)}
          >
            {editing ? "TUTUP EDITOR ▲" : "EDIT POSISI KARAKTER ⚙"}
          </button>

          {editing && (
            <div className="bara-editor-panel">
              <div className="bara-editor-heading">
                <strong>CHARACTER POSITION EDITOR</strong>
                <small>{saving ? "MENYIMPAN..." : status}</small>
              </div>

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
                {([
                  ["POSISI X", "x", -20, 120],
                  ["POSISI Y", "y", -20, 120],
                  ["LEBAR", "w", 5, 100],
                  ["TINGGI", "h", 5, 100],
                ] as const).map(([label, field, min, max]) => (
                  <label key={field}>
                    {label}
                    <input
                      type="range"
                      min={min}
                      max={max}
                      value={selectedPart[field]}
                      disabled={field !== "x" && field !== "y" && selectedPart.locked}
                      onChange={(event) =>
                        updatePart(selected, {
                          [field]: Number(event.target.value),
                        })
                      }
                    />
                    <span>{selectedPart[field].toFixed(1)}%</span>
                  </label>
                ))}
              </div>

              <div className="bara-editor-actions">
                <button
                  onClick={() =>
                    updatePart(selected, {
                      locked: !selectedPart.locked,
                    })
                  }
                >
                  {selectedPart.locked ? "BUKA KUNCI BAGIAN" : "KUNCI BAGIAN"}
                </button>

                <button onClick={() => togglePair("arm-left", "arm-right")}>
                  KUNCI / BUKA KEDUA TANGAN
                </button>

                <button onClick={() => togglePair("leg-left", "leg-right")}>
                  KUNCI / BUKA KEDUA KAKI
                </button>

                <button
                  className="bara-save-now"
                  disabled={saving}
                  onClick={() => void saveNow()}
                >
                  {saving ? "MENYIMPAN..." : "SIMPAN & KUNCI ✓"}
                </button>

                <button
                  className="bara-reset"
                  onClick={() => {
                    if (confirm("Reset semua posisi karakter?")) {
                      setLayout(DEFAULT_LAYOUT);
                    }
                  }}
                >
                  RESET POSISI
                </button>
              </div>

              <small className="bara-editor-help">
                Ketuk bagian untuk memilih, geser dengan jari untuk
                memindahkan. Atur ukuran dengan slider. Tekan SIMPAN & KUNCI
                setelah selesai.
              </small>
            </div>
          )}
        </div>
      )}

      {!ready && <small className="bara-loading">{status}</small>}
    </div>
  );
      }
