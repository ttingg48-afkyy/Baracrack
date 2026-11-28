
import { NextResponse } from "next/server";
import { requireUser, adminClient } from "@/lib/supabase";
import { assertAccountAccess, hasPanelSession } from "@/lib/control";

export const runtime = "nodejs";

const DEFAULT_LAYOUT = {
  head: { x: 20, y: 10, w: 60, h: 40, locked: false },
  body: { x: 23, y: 35, w: 54, h: 45, locked: false },
  "arm-left": { x: 0, y: 53, w: 32, h: 34, locked: false },
  "arm-right": { x: 68, y: 47, w: 32, h: 34, locked: false },
  "leg-left": { x: 27, y: 67, w: 25, h: 25, locked: false },
  "leg-right": { x: 48, y: 67, w: 25, h: 25, locked: false },
};

function errorStatus(error: any) {
  if (error?.message === "UNAUTHORIZED") return 401;
  if (
    error?.message === "ACCOUNT_BANNED" ||
    error?.message === "ACCOUNT_JAILED"
  ) return 403;
  return 500;
}

export async function GET() {
  try {
    const user = await requireUser();
    await assertAccountAccess(user.email || "");

    const admin = await adminClient();
    const { data, error } = await admin
      .from("bara_mascot_layout")
      .select("layout")
      .eq("id", 1)
      .maybeSingle();

    if (error) throw error;

    return NextResponse.json({
      layout: data?.layout || DEFAULT_LAYOUT,
      canEdit: await hasPanelSession(),
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Gagal mengambil layout." },
      { status: errorStatus(error) }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    await assertAccountAccess(user.email || "");

    if (!(await hasPanelSession())) {
      return NextResponse.json(
        { error: "Khusus admin. Buka panel dengan PIN terlebih dahulu." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const layout = body.layout;

    const keys = [
      "head",
      "body",
      "arm-left",
      "arm-right",
      "leg-left",
      "leg-right",
    ];

    if (!layout || typeof layout !== "object") {
      return NextResponse.json(
        { error: "Layout tidak valid." },
        { status: 400 }
      );
    }

    const clean: Record<string, any> = {};

    for (const key of keys) {
      const part = layout[key];

      if (!part) {
        return NextResponse.json(
          { error: `Bagian ${key} tidak ditemukan.` },
          { status: 400 }
        );
      }

      const values = ["x", "y", "w", "h"];

      for (const value of values) {
        if (
          typeof part[value] !== "number" ||
          !Number.isFinite(part[value])
        ) {
          return NextResponse.json(
            { error: `Nilai ${key}.${value} tidak valid.` },
            { status: 400 }
          );
        }
      }

      clean[key] = {
        x: Math.max(-50, Math.min(150, part.x)),
        y: Math.max(-50, Math.min(150, part.y)),
        w: Math.max(1, Math.min(150, part.w)),
        h: Math.max(1, Math.min(150, part.h)),
        locked: Boolean(part.locked),
      };
    }

    const admin = await adminClient();

    const { error } = await admin
      .from("bara_mascot_layout")
      .upsert(
        {
          id: 1,
          layout: clean,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

    if (error) throw error;

    return NextResponse.json({
      ok: true,
      message: "Posisi karakter berhasil disimpan.",
    });
  } catch (error: any) {
    console.error("[BARA MASCOT SAVE]", error);

    return NextResponse.json(
      { error: error.message || "Gagal menyimpan layout." },
      { status: errorStatus(error) }
    );
  }
      }
       
