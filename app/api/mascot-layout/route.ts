
import { NextResponse } from "next/server";
import { requireUser, adminClient } from "@/lib/supabase";
import {
  assertAccountAccess,
  hasPanelSession,
} from "@/lib/control";

export const runtime = "nodejs";

const MAX_VALUE = 9282828;

const DEFAULT_LAYOUT = {
  head: { x: 20, y: 10, w: 60, h: 40, locked: false },
  body: { x: 23, y: 35, w: 54, h: 45, locked: false },
  "arm-left": { x: 0, y: 53, w: 32, h: 34, locked: false },
  "arm-right": { x: 68, y: 47, w: 32, h: 34, locked: false },
  "leg-left": { x: 27, y: 67, w: 25, h: 25, locked: false },
  "leg-right": { x: 48, y: 67, w: 25, h: 25, locked: false },
};

const KEYS = [
  "head",
  "body",
  "arm-left",
  "arm-right",
  "leg-left",
  "leg-right",
] as const;

function errorStatus(error: any) {
  if (error?.message === "UNAUTHORIZED") return 401;

  if (
    error?.message === "ACCOUNT_BANNED" ||
    error?.message === "ACCOUNT_JAILED"
  ) {
    return 403;
  }

  if (error?.message === "ADMIN_PANEL_LOCKED") return 403;

  return 500;
}

async function authorize() {
  const user = await requireUser();

  await assertAccountAccess(user.email || "");

  if (!(await hasPanelSession())) {
    throw new Error("ADMIN_PANEL_LOCKED");
  }

  return user;
}

export async function GET() {
  try {
    const user = await requireUser();

    await assertAccountAccess(user.email || "");

    const admin = adminClient();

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
    console.error("[BARA MASCOT GET]", error);

    return NextResponse.json(
      {
        error: error.message || "Gagal mengambil layout.",
      },
      {
        status: errorStatus(error),
      }
    );
  }
}

export async function POST(req: Request) {
  try {
    await authorize();

    const body = await req.json();
    const layout = body?.layout;

    if (!layout || typeof layout !== "object") {
      return NextResponse.json(
        { error: "Layout tidak valid." },
        { status: 400 }
      );
    }

    const clean: Record<string, any> = {};

    for (const key of KEYS) {
      const part = layout[key];

      if (!part || typeof part !== "object") {
        return NextResponse.json(
          { error: `Bagian ${key} tidak ditemukan.` },
          { status: 400 }
        );
      }

      for (const field of ["x", "y", "w", "h"] as const) {
        const value = part[field];

        if (
          typeof value !== "number" ||
          !Number.isFinite(value) ||
          value < 0 ||
          value > MAX_VALUE
        ) {
          return NextResponse.json(
            {
              error: `${key}.${field} harus berupa angka dari 0 sampai ${MAX_VALUE}.`,
            },
            { status: 400 }
          );
        }
      }

      clean[key] = {
        x: part.x,
        y: part.y,
        w: part.w,
        h: part.h,
        locked: Boolean(part.locked),
      };
    }

    const admin = adminClient();

    const { error } = await admin
      .from("bara_mascot_layout")
      .upsert(
        {
          id: 1,
          layout: clean,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "id",
        }
      );

    if (error) throw error;

    return NextResponse.json({
      ok: true,
      message: "Karakter berhasil disimpan.",
      layout: clean,
    });
  } catch (error: any) {
    console.error("[BARA MASCOT POST]", error);

    return NextResponse.json(
      {
        error: error.message || "Gagal menyimpan layout.",
      },
      {
        status: errorStatus(error),
      }
    );
  }
    }
