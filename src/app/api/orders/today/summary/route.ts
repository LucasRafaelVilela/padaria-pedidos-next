// GET /api/orders/today/summary — resumo de produção de hoje.

import { groupedByCategory } from "@/lib/summary";
import { formatBr, todayIsoDate } from "@/lib/time";
import { json } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(): Promise<Response> {
  const iso = todayIsoDate();
  const grouped = await groupedByCategory(iso);
  return json({ date: formatBr(new Date(`${iso}T12:00:00Z`)), grouped });
}
