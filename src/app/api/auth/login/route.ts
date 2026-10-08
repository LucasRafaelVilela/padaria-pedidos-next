// POST /api/auth/login — autenticação do painel.

import { z } from "zod";
import { verifyPanelPassword } from "@/lib/auth";
import { issueSession } from "@/lib/session";
import { rateLimiters } from "@/lib/redis";
import { badRequest, clientIpFrom, json, unauthorized } from "@/lib/http";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";

const Body = z.object({ password: z.string().min(1) });

export async function POST(req: Request): Promise<Response> {
  const ip = clientIpFrom(req);
  const limiter = rateLimiters.login();
  const { success } = await limiter.limit(`login:${ip}`);
  if (!success) {
    return new Response(JSON.stringify({ error: "Muitas tentativas" }), {
      status: 429,
      headers: { "content-type": "application/json" },
    });
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return badRequest("JSON inválido");
  }
  const parsed = Body.safeParse(payload);
  if (!parsed.success) return badRequest("Senha obrigatória");

  const ok = await verifyPanelPassword(parsed.data.password);
  if (!ok) {
    logger.warn("Panel login failed", { ip });
    return unauthorized("Senha incorreta.");
  }

  await issueSession();
  return json({ ok: true });
}
