// GET /api/orders/today — pedidos do dia.

import { prisma } from "@/lib/db";
import { json } from "@/lib/http";
import { formatOrder } from "@/lib/order-formatter";
import { todayIsoDate } from "@/lib/time";

export const runtime = "nodejs";

export async function GET(): Promise<Response> {
  const today = todayIsoDate();
  const start = new Date(`${today}T00:00:00.000Z`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

  const orders = await prisma.order.findMany({
    where: { orderDate: { gte: start, lt: end } },
    include: { customer: true, items: { include: { product: true } } },
    orderBy: { createdAt: "desc" },
  });

  return json(orders.map(formatOrder));
}
