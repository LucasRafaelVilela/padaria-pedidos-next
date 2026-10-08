// GET /api/orders/:id — detalhes de um pedido.

import { prisma } from "@/lib/db";
import { badRequest, json, notFound } from "@/lib/http";
import { formatOrder } from "@/lib/order-formatter";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await ctx.params;
  const parsed = Number.parseInt(id, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return badRequest("ID inválido");

  const order = await prisma.order.findUnique({
    where: { id: parsed },
    include: { customer: true, items: { include: { product: true } } },
  });
  if (order === null) return notFound("Pedido não encontrado");

  return json(formatOrder(order));
}
