// Resumo agregado de produção por data — equivalente ao SummaryService.

import { prisma } from "@/lib/db";
import { CATEGORY_KEYS, type CategoryKey } from "@/lib/whatsapp/types";

export type SummaryItem = {
  id: number;
  name: string;
  category: string;
  sortOrder: number;
  total: number;
};

export async function groupedByCategory(
  isoDate: string,
): Promise<Record<string, SummaryItem[]>> {
  const start = new Date(`${isoDate}T00:00:00.000Z`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

  const rows = await prisma.orderItem.groupBy({
    by: ["productId"],
    where: {
      order: {
        orderDate: { gte: start, lt: end },
      },
    },
    _sum: { quantity: true },
  });
  const totalById = new Map<number, number>();
  for (const r of rows) totalById.set(r.productId, r._sum.quantity ?? 0);

  const products = await prisma.product.findMany({
    where: { active: true },
    orderBy: { sortOrder: "asc" },
  });

  const out: Record<string, SummaryItem[]> = {};
  for (const cat of CATEGORY_KEYS) out[cat] = [];

  for (const p of products) {
    const bucket = out[p.category as CategoryKey] ?? [];
    bucket.push({
      id: p.id,
      name: p.name,
      category: p.category,
      sortOrder: p.sortOrder,
      total: totalById.get(p.id) ?? 0,
    });
    out[p.category] = bucket;
  }

  return out;
}
