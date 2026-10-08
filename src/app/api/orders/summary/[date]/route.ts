// GET /api/orders/summary/:date — resumo agregado por data.

import { badRequest, json } from "@/lib/http";
import { groupedByCategory } from "@/lib/summary";
import { formatBr, isValidIsoDate } from "@/lib/time";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ date: string }> },
): Promise<Response> {
  const { date } = await ctx.params;
  if (!isValidIsoDate(date)) {
    return badRequest("Data inválida. Use o formato YYYY-MM-DD");
  }

  const grouped = await groupedByCategory(date);
  return json({ date: formatBr(new Date(`${date}T12:00:00Z`)), grouped });
}
