"use client";

import { useEffect, useState } from "react";
import { OrderCard } from "@/components/OrderCard";
import type { HistoryResponse, OrderDTO } from "@/types/api";

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as T;
}

export default function HistoryPage(): React.ReactElement {
  const [data, setData] = useState<Record<string, OrderDTO[]>>({});
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);

  async function load(p: number): Promise<void> {
    setLoading(true);
    try {
      const res = await fetchJson<HistoryResponse>(
        `/api/orders/history?page=${p}`,
      );
      setData(res.data);
      setLastPage(res.last_page);
      setPage(res.current_page);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load(1);
  }, []);

  const dates = Object.keys(data).sort((a, b) => (a < b ? 1 : -1));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl font-extrabold tracking-tight text-brown-800">
          Histórico
        </h1>
        <p className="mt-1 text-sm text-brown-700/60">
          Pedidos de datas anteriores
        </p>
      </header>

      {loading ? (
        <div className="py-16 text-center text-brown-700/60">Carregando...</div>
      ) : dates.length === 0 ? (
        <div className="py-16 text-center text-brown-700/60">
          Nenhum pedido no histórico ainda.
        </div>
      ) : (
        <div className="space-y-8">
          {dates.map((d) => {
            const orders = data[d] ?? [];
            const first = orders[0];
            const label = first?.order_date_formatted ?? d;
            return (
              <section key={d} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-xl font-bold text-brown-800">
                    {label}
                  </h2>
                  <a
                    href={`/api/print/date/${d}`}
                    className="btn btn-sm btn-outline-brown"
                  >
                    Baixar produção do dia
                  </a>
                </div>
                <div className="space-y-3">
                  {orders.map((o) => (
                    <OrderCard key={o.id} order={o} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => void load(page - 1)}
          disabled={page <= 1}
        >
          ← Anterior
        </button>
        <span className="text-sm text-brown-700/70">
          Página {page} de {lastPage}
        </span>
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => void load(page + 1)}
          disabled={page >= lastPage}
        >
          Próxima →
        </button>
      </div>
    </div>
  );
}
