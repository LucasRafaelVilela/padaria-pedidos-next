// GET /api/print/batch/list — IDs dos pedidos de hoje (p/ download sequencial).

import { prisma } from "@/lib/db";
import { json } from "@/lib/http";
import { todayIsoDate } from "@/lib/time";

export const runtime = "nodejs";

export async function GET(): Promise<Response> {
  const iso = todayIsoDate();
  const start = new Date(`${iso}T00:00:00.000Z`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

  const rows = await prisma.order.findMany({
    where: { orderDate: { gte: start, lt: end } },
    select: { id: true },
    orderBy: { createdAt: "asc" },
  });

  return json({
    date: iso,
    count: rows.length,
    order_ids: rows.map((r) => r.id),
  });
}
