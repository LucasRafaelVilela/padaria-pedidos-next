import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatOrder } from "@/lib/order-formatter";
import { categoryLabel } from "@/lib/whatsapp/types";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  const { id } = await params;
  const parsed = Number.parseInt(id, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) notFound();

  const row = await prisma.order.findUnique({
    where: { id: parsed },
    include: { customer: true, items: { include: { product: true } } },
  });
  if (row === null) notFound();

  const order = formatOrder(row);

  const grouped = new Map<string, typeof order.items>();
  for (const it of order.items) {
    const list = grouped.get(it.product.category) ?? [];
    list.push(it);
    grouped.set(it.product.category, list);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/" className="btn btn-sm btn-outline">
          ← Voltar
        </Link>
        <h1 className="font-serif text-2xl font-extrabold text-brown-800">
          Pedido #{order.id}
        </h1>
        <a
          href={`/api/print/order/${order.id}`}
          className="btn btn-sm btn-outline-brown ml-auto"
        >
          Baixar PDF
        </a>
      </div>

      <div className="card space-y-2">
        <div className="text-sm font-bold text-brown-800">
          {order.customer.name ?? "Sem nome"}
        </div>
        <div className="text-xs text-brown-700/60">
          {order.customer.phone_formatted} · {order.order_date_formatted} ·{" "}
          {order.created_at}
        </div>
      </div>

      <div className="card space-y-4">
        {[...grouped.entries()].map(([cat, items]) => (
          <div key={cat}>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-brown-700/60">
              {categoryLabel(cat)}
            </div>
            <ul className="space-y-1 text-sm">
              {items.map((it) => (
                <li
                  key={it.id}
                  className="flex items-center justify-between border-b border-cream-300 py-1.5"
                >
                  <span>{it.product.name}</span>
                  <span className="font-bold">{it.quantity}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {order.raw_message !== null && order.raw_message !== "" ? (
        <div className="card">
          <div className="mb-1 text-xs font-bold uppercase tracking-wider text-brown-700/60">
            Mensagem original
          </div>
          <p className="whitespace-pre-wrap text-sm text-brown-900">
            {order.raw_message}
          </p>
        </div>
      ) : null}
    </div>
  );
}
