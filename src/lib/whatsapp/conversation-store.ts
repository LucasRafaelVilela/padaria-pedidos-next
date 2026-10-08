// Persistência da conversa em Redis (Upstash). TTL = 20 min, igual ao Laravel.

import { getRedis } from "@/lib/redis";
import type { ConversationState } from "@/lib/whatsapp/types";

const TTL_SECONDS = 20 * 60;

function key(phone: string): string {
  return `conv:${phone}`;
}

export async function getConversation(
  phone: string,
): Promise<ConversationState | null> {
  const data = await getRedis().get<ConversationState>(key(phone));
  return data ?? null;
}

export async function saveConversation(
  phone: string,
  state: ConversationState,
): Promise<void> {
  await getRedis().set(key(phone), state, { ex: TTL_SECONDS });
}

export async function clearConversation(phone: string): Promise<void> {
  await getRedis().del(key(phone));
}
