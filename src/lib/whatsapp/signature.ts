// Validação HMAC-SHA256 do webhook da Cloud API (X-Hub-Signature-256).

import crypto from "node:crypto";
import { config } from "@/lib/config";
import { logger } from "@/lib/logger";

// Comparação em tempo constante entre dois buffers de mesmo tamanho.
function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return crypto.timingSafeEqual(ab, bb);
}

export function hasValidSignature(rawBody: string, headerValue: string | null): boolean {
  if (!config.whatsappCloud.isConfigured()) {
    // Mesmo que o envio não esteja configurado, o appSecret pode estar — o que
    // valida: separamos a checagem aqui.
  }

  const appSecret = (process.env["WHATSAPP_APP_SECRET"] ?? "").trim();
  if (appSecret === "") {
    logger.warn(
      "WhatsApp Cloud webhook POST recusado: WHATSAPP_APP_SECRET não configurado.",
    );
    return false;
  }

  if (headerValue === null) return false;
  if (!headerValue.startsWith("sha256=")) return false;

  const expected =
    "sha256=" +
    crypto.createHmac("sha256", appSecret).update(rawBody).digest("hex");

  return timingSafeEqualHex(expected, headerValue);
}

export function matchesVerifyToken(mode: string, token: string): boolean {
  if (mode !== "subscribe") return false;
  const expected = (process.env["WHATSAPP_WEBHOOK_VERIFY_TOKEN"] ?? "").trim();
  if (expected === "") return false;
  return timingSafeEqualHex(expected, token);
}
