import { isAuthenticated } from "@/lib/session";
import { json } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(): Promise<Response> {
  const authenticated = await isAuthenticated();
  return json({ authenticated });
}
