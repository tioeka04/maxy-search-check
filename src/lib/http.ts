import { NextResponse } from "next/server";
import { z } from "zod";

/** Tolak POST dari situs lain (CSRF ke localhost) dan body non-JSON. */
export function guard(req: Request): NextResponse | null {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin) { try { if (new URL(origin).host !== host) return err("Origin tidak diizinkan", 403); } catch { return err("Origin tidak valid", 403); } }
  if (req.method !== "GET" && !(req.headers.get("content-type") ?? "").includes("application/json")) return err("Content-Type harus application/json", 415);
  return null;
}

export function err(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ ok: false, message, ...extra }, { status });
}

export async function readJson<T extends z.ZodTypeAny>(req: Request, schema: T, maxBytes = 200_000): Promise<{ data: z.infer<T> } | { error: NextResponse }> {
  const text = await req.text();
  if (text.length > maxBytes) return { error: err("Data terlalu besar", 413) };
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { error: err("JSON tidak valid") }; }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { error: err("Data tidak valid", 400, { issues: parsed.error.issues.slice(0, 10).map((i) => `${i.path.join(".")}: ${i.message}`) }) };
  return { data: parsed.data };
}
