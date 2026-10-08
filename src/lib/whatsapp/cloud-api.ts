// Cliente da WhatsApp Cloud API (Meta Graph API).
// POST https://graph.facebook.com/{version}/{phone_number_id}/messages

import { config } from "@/lib/config";
import { logger } from "@/lib/logger";
import type { ListSpec } from "@/lib/whatsapp/types";

function endpoint(): string {
  const v = config.whatsappCloud.apiVersion;
  const id = config.whatsappCloud.getPhoneNumberId();
  return `https://graph.facebook.com/${v}/${id}/messages`;
}

async function post(payload: unknown): Promise<boolean> {
  if (!config.whatsappCloud.isConfigured()) {
    logger.warn(
      "WhatsApp Cloud API não configurada (token/phone_number_id ausentes).",
    );
    return false;
  }

  try {
    const res = await fetch(endpoint(), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.whatsappCloud.getToken()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      // Vercel edge/node: timeout implícito; o próprio runtime limita.
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      logger.error("WhatsApp Cloud API send failed", {
        status: res.status,
        body,
      });
      return false;
    }
    return true;
  } catch (e: unknown) {
    logger.error("WhatsApp Cloud API send error", {
      message: e instanceof Error ? e.message : String(e),
    });
    return false;
  }
}

export function sendText(to: string, message: string): Promise<boolean> {
  return post({
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "text",
    text: { preview_url: false, body: message },
  });
}

// Converte ListSpec interno → payload interactive list da Cloud API.
// Limites: título da linha ≤ 24, botão ≤ 20, header/footer ≤ 60.
export function sendInteractiveList(to: string, list: ListSpec): Promise<boolean> {
  const sections = list.sections.map((s) => ({
    title: s.title.slice(0, 24),
    rows: s.rows.map((r) => ({ id: r.id, title: r.title.slice(0, 24) })),
  }));

  const interactive: Record<string, unknown> = {
    type: "list",
    body: { text: list.body },
    action: {
      button: list.button.slice(0, 20),
      sections,
    },
  };
  if (list.title !== "") {
    interactive["header"] = { type: "text", text: list.title.slice(0, 60) };
  }
  if (list.footer !== "") {
    interactive["footer"] = { text: list.footer.slice(0, 60) };
  }

  return post({
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "interactive",
    interactive,
  });
}
