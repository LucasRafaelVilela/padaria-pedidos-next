// Webhook da WhatsApp Cloud API (Meta).
// GET  → verificação (hub.challenge).
// POST → mensagens recebidas, validadas por HMAC-SHA256.

import { NextResponse } from "next/server";
import { hasValidSignature, matchesVerifyToken } from "@/lib/whatsapp/signature";
import { extractMessages } from "@/lib/whatsapp/parse-payload";
import { handle } from "@/lib/whatsapp/conversation";
import { sendInteractiveList, sendText } from "@/lib/whatsapp/cloud-api";
import { config } from "@/lib/config";
import { rateLimiters } from "@/lib/redis";
import { clientIpFrom } from "@/lib/http";
import { logger } from "@/lib/logger";

// Node runtime (precisamos de crypto nativo p/ HMAC).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode") ?? "";
  const token = url.searchParams.get("hub.verify_token") ?? "";
  const challenge = url.searchParams.get("hub.challenge") ?? "";

  if (matchesVerifyToken(mode, token)) {
    return new Response(challenge, {
      status: 200,
      headers: { "content-type": "text/plain" },
    });
  }
  return new Response("Forbidden", { status: 403 });
}

export async function POST(req: Request): Promise<Response> {
  const ip = clientIpFrom(req);

  // Rate limit por IP antes de qualquer trabalho pesado.
  const limiter = rateLimiters.webhook();
  const { success } = await limiter.limit(`wh:${ip}`);
  if (!success) {
    return NextResponse.json({ error: "rate limited" }, { status: 429 });
  }

  const raw = await req.text();
  if (!hasValidSignature(raw, req.headers.get("x-hub-signature-256"))) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: true }); // responde 200 pra Meta não re-tentar
  }

  try {
    const messages = extractMessages(payload);
    await Promise.all(
      messages.map(async (m) => {
        const result = await handle(m.from, m.text, m.name, m.selectedId);
        let sentList = false;
        if (result.list !== undefined && config.whatsappCloud.useInteractiveList) {
          sentList = await sendInteractiveList(m.from, result.list);
        }
        if (!sentList && result.reply !== null && result.reply !== "") {
          await sendText(m.from, result.reply);
        }
      }),
    );
  } catch (e: unknown) {
    logger.error("Cloud webhook handling error", {
      message: e instanceof Error ? e.message : String(e),
    });
  }

  // Sempre 200 pra Meta não reencaminhar.
  return NextResponse.json({ ok: true });
}
