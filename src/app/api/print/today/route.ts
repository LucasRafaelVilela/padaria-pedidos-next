// GET /api/print/today — PDF da produção de hoje.

import { prisma } from "@/lib/db";
import { renderProductionPdf } from "@/lib/pdf/production-pdf";
import { formatBr, todayIsoDate } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const iso = todayIsoDate();
  const start = new Date(`${iso}T00:00:00.000Z`);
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
      "content-disposition": `attachment; filename="producao_${iso}.pdf"`,
    },
  });
}
