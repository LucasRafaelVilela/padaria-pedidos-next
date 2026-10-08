// GET /api/print/order/:id — PDF de um pedido individual.

import { prisma } from "@/lib/db";
import { renderOrderPdf } from "@/lib/pdf/order-pdf";
import { badRequest, notFound } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

  const pdf = await renderOrderPdf(order);
  const safePhone = order.customer.phone.replace(/\D/g, "");
  const u8 = new Uint8Array(pdf);
  return new Response(u8, {
    status: 200,
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="pedido_${order.id}_${safePhone}.pdf"`,
    },
  });
}
