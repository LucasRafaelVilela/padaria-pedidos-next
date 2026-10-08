// Helpers de response/erro consistentes para route handlers.

import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/session";

export function json<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json(data, init);
}

export function badRequest(message: string): NextResponse {
  return NextResponse.json({ error: message }, { status: 422 });
}

export function unauthorized(message = "Não autorizado"): NextResponse {
  return NextResponse.json({ error: message }, { status: 401 });
}

export function forbidden(message = "Proibido"): NextResponse {
  return NextResponse.json({ error: message }, { status: 403 });
}

export function notFound(message = "Não encontrado"): NextResponse {
  return NextResponse.json({ error: message }, { status: 404 });
}

export function internalError(message = "Erro interno"): NextResponse {
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function requirePanel(): Promise<NextResponse | null> {
  const ok = await isAuthenticated();
  return ok ? null : unauthorized();
}

export function clientIpFrom(req: Request): string {
  const h = req.headers;
  const xff = h.get("x-forwarded-for");
  if (xff !== null && xff !== "") {
    const first = xff.split(",")[0];
    if (first !== undefined) return first.trim();
  }
  return h.get("x-real-ip") ?? "unknown";
}
