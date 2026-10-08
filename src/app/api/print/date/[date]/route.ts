// GET /api/print/date/:date — PDF de produção para uma data arbitrária.

import { prisma } from "@/lib/db";
import { renderProductionPdf } from "@/lib/pdf/production-pdf";
import { badRequest } from "@/lib/http";
import { formatBr, isValidIsoDate } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ date: string }> },
): Promise<Response> {
  const { date } = await ctx.params;
  if (!isValidIsoDate(date)) {
    return badRequest("Data inválida. Use o formato YYYY-MM-DD");
  }

  const start = new Date(`${date}T00:00:00.000Z`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

  const orders = await prisma.order.findMany({
    where: { orderDate: { gte: start, lt: end } },
    include: { customer: true, items: { include: { product: true } } },
    orderBy: { createdAt: "asc" },
  });

  const pdf = await renderProductionPdf(formatBr(start), orders);
  const u8 = new Uint8Array(pdf);
  return new Response(u8, {
    status: 200,
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="producao_${date}.pdf"`,
    },
  });
}
