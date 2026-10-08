// GET /api/products — lista produtos ativos agrupados por categoria.

import { prisma } from "@/lib/db";
import { json } from "@/lib/http";

export const runtime = "nodejs";

type ProductDto = { id: number; name: string; category: string; unit: string };

export async function GET(): Promise<Response> {
  const products = await prisma.product.findMany({
    where: { active: true },
    orderBy: [{ category: "asc" }, { sortOrder: "asc" }],
  });

  const grouped: Record<string, ProductDto[]> = {};
  for (const p of products) {
    const bucket = grouped[p.category] ?? [];
    bucket.push({ id: p.id, name: p.name, category: p.category, unit: p.unit });
    grouped[p.category] = bucket;
  }

  return json(grouped);
}
