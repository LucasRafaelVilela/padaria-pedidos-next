import { destroySession } from "@/lib/session";
import { json } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(): Promise<Response> {
  await destroySession();
  return json({ ok: true });
}
