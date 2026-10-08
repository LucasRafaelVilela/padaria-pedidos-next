// GET /api/orders/search?phone=... — busca pedidos por número.

import { prisma } from "@/lib/db";
import { badRequest, json } from "@/lib/http";
import { digitsOnly } from "@/lib/phone";
import { formatOrder } from "@/lib/order-formatter";

export const runtime = "nodejs";

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const phone = digitsOnly(url.searchParams.get("phone") ?? "");
  if (phone.length < 8) return badRequest("Número inválido");

  const customer = await prisma.customer.findFirst({
    where: { phone: { startsWith: phone } },
  });
  if (customer === null) return json([]);

  const orders = await prisma.order.findMany({
    where: { customerId: customer.id },
    include: { customer: true, items: { include: { product: true } } },
    orderBy: [{ orderDate: "desc" }, { createdAt: "desc" }],
  });

  return json(orders.map(formatOrder));
}
