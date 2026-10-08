"use client";

import Link from "next/link";
import type { OrderDTO } from "@/types/api";
import { categoryLabel } from "@/lib/whatsapp/types";

export function OrderCard({ order }: { order: OrderDTO }): React.ReactElement {
  const totalItems = order.items.reduce((s, i) => s + i.quantity, 0);
  const grouped = new Map<string, OrderDTO["items"]>();
  for (const it of order.items) {
    const list = grouped.get(it.product.category) ?? [];
    list.push(it);
    grouped.set(it.product.category, list);
  }

  const badgeCls =
    order.status === "confirmed"
      ? "badge badge-confirmed"
      : order.status === "cancelled"
        ? "badge badge-cancelled"
        : "badge badge-pending";

  return (
    <div className="card space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-serif text-lg font-bold text-brown-800">
              #{order.id}
            </span>
            <span className={badgeCls}>{order.status}</span>
          </div>
          <div className="text-sm font-semibold text-brown-900">
            {order.customer.name ?? "Sem nome"}
          </div>
          <div className="text-xs text-brown-700/60">
            {order.customer.phone_formatted} · {order.created_at}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-cream-200 px-3 py-1 text-xs font-semibold text-brown-700">
            {totalItems} itens
          </span>
          <Link
            href={`/pedidos/${order.id}`}
            className="btn btn-sm btn-outline"
          >
            Detalhes
          </Link>
          <a
            href={`/api/print/order/${order.id}`}
            className="btn btn-sm btn-outline-brown"
          >
            PDF
          </a>
        </div>
      </div>
      <div className="space-y-2">
        {[...grouped.entries()].map(([cat, items]) => (
          <div key={cat}>
            <div className="text-[11px] font-bold uppercase tracking-wider text-brown-700/60">
              {categoryLabel(cat)}
            </div>
            <ul className="mt-1 space-y-0.5 text-sm text-brown-900">
              {items.map((it) => (
                <li key={it.id} className="flex justify-between">
                  <span>{it.product.name}</span>
                  <span className="font-bold">{it.quantity}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
