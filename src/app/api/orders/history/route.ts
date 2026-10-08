// GET /api/orders/history — pedidos passados paginados (50 por página).

import { prisma } from "@/lib/db";
import { json } from "@/lib/http";
import { formatOrder } from "@/lib/order-formatter";
import { todayIsoDate } from "@/lib/time";

export const runtime = "nodejs";

const PAGE_SIZE = 50;

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const pageRaw = url.searchParams.get("page") ?? "1";
  const page = Math.max(1, Number.parseInt(pageRaw, 10) || 1);
  const today = todayIsoDate();
  const startOfToday = new Date(`${today}T00:00:00.000Z`);

  const where = { orderDate: { lt: startOfToday } };
  const [total, items] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      include: { customer: true, items: { include: { product: true } } },
      orderBy: [{ orderDate: "desc" }, { createdAt: "desc" }],
      take: PAGE_SIZE,
      skip: (page - 1) * PAGE_SIZE,
    }),
  ]);

  const formatted = items.map(formatOrder);
  const grouped: Record<string, typeof formatted> = {};
  for (const o of formatted) {
    const bucket = grouped[o.order_date] ?? [];
    bucket.push(o);
    grouped[o.order_date] = bucket;
  }

  return json({
    data: grouped,
    current_page: page,
    last_page: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    total,
  });
}
