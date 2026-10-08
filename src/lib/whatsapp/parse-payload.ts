// Extrai mensagens do payload oficial da Cloud API:
//   entry[].changes[].value.messages[]  (+ value.contacts[] para nome).

import type { IncomingMessage } from "@/lib/whatsapp/types";

function asRecord(v: unknown): Record<string, unknown> | null {
  if (typeof v === "object" && v !== null && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  return null;
}

function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

function asString(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function parseMessageContent(
  message: Record<string, unknown>,
): { text: string; selectedId: string | null } {
  const type = asString(message["type"]);

  if (type === "text") {
    const txt = asRecord(message["text"]);
    return { text: asString(txt?.["body"]).trim(), selectedId: null };
  }

  if (type === "interactive") {
    const interactive = asRecord(message["interactive"]);
    const kind = asString(interactive?.["type"]);

    if (kind === "list_reply") {
      const r = asRecord(interactive?.["list_reply"]);
      const id = asString(r?.["id"]);
      return {
        text: asString(r?.["title"]),
        selectedId: id === "" ? null : id,
      };
    }

    if (kind === "button_reply") {
      const r = asRecord(interactive?.["button_reply"]);
      const id = asString(r?.["id"]);
      return {
        text: asString(r?.["title"]),
        selectedId: id === "" ? null : id,
      };
    }
  }

  return { text: "", selectedId: null };
}

export function extractMessages(payload: unknown): IncomingMessage[] {
  const out: IncomingMessage[] = [];
  const root = asRecord(payload);
  if (root === null) return out;

  for (const entry of asArray(root["entry"])) {
    const entryRec = asRecord(entry);
    if (entryRec === null) continue;

    for (const change of asArray(entryRec["changes"])) {
      const changeRec = asRecord(change);
      const value = asRecord(changeRec?.["value"]);
      if (value === null) continue;

      const nameByWa = new Map<string, string | null>();
      for (const c of asArray(value["contacts"])) {
        const cr = asRecord(c);
        const waId = asString(cr?.["wa_id"]);
        if (waId === "") continue;
        const profile = asRecord(cr?.["profile"]);
        const nm = asString(profile?.["name"]);
        nameByWa.set(waId, nm === "" ? null : nm);
      }

      for (const msg of asArray(value["messages"])) {
        const mr = asRecord(msg);
        if (mr === null) continue;
        const from = asString(mr["from"]);
        if (from === "") continue;

        const { text, selectedId } = parseMessageContent(mr);
        if (text === "" && selectedId === null) continue;

        out.push({
          from,
          text,
          name: nameByWa.get(from) ?? null,
          selectedId,
        });
      }
    }
  }

  return out;
}
