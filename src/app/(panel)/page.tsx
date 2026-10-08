"use client";

import { useEffect, useMemo, useState } from "react";
import { OrderCard } from "@/components/OrderCard";
import type { OrderDTO, SummaryResponse } from "@/types/api";

type State = {
  orders: OrderDTO[];
  summary: Array<{ id: number; name: string; total: number }>;
  loading: boolean;
};

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as T;
}

export default function TodayPage(): React.ReactElement {
  const [state, setState] = useState<State>({
    orders: [],
    summary: [],
    loading: true,
  });
  const [searchPhone, setSearchPhone] = useState("");
  const [searchResults, setSearchResults] = useState<OrderDTO[] | null>(null);

  async function load(): Promise<void> {
    setState((s) => ({ ...s, loading: true }));
    try {
      const [orders, summary] = await Promise.all([
        fetchJson<OrderDTO[]>("/api/orders/today"),
        fetchJson<SummaryResponse>("/api/orders/today/summary"),
      ]);
      const flat = Object.values(summary.grouped)
        .flat()
        .map((i) => ({ id: i.id, name: i.name, total: i.total }));
      setState({ orders, summary: flat, loading: false });
    } catch {
      setState((s) => ({ ...s, loading: false }));
    }
  }

  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 60_000);
    return () => window.clearInterval(t);
  }, []);

  async function doSearch(): Promise<void> {
    if (searchPhone.trim() === "") return;
    try {
      const data = await fetchJson<OrderDTO[]>(
        `/api/orders/search?phone=${encodeURIComponent(searchPhone)}`,
      );
      setSearchResults(data);
    } catch {
      setSearchResults([]);
    }
  }

  function clearSearch(): void {
    setSearchPhone("");
    setSearchResults(null);
  }

  async function downloadBatch(): Promise<void> {
    const list = await fetchJson<{ order_ids: number[] }>(
      "/api/print/batch/list",
    );
    for (let i = 0; i < list.order_ids.length; i += 1) {
      const id = list.order_ids[i];
      const a = document.createElement("a");
      a.href = `/api/print/order/${id}?t=${Date.now()}`;
      a.click();
      if (i < list.order_ids.length - 1) {
        await new Promise((r) => setTimeout(r, 500));
      }
    }
  }

  const displayOrders = searchResults ?? state.orders;
  const summaryNonZero = useMemo(
    () => state.summary.filter((i) => i.total > 0),
    [state.summary],
  );
  const totalItems = state.orders.reduce(
    (s, o) => s + o.items.reduce((si, i) => si + i.quantity, 0),
    0,
  );
  const confirmed = state.orders.filter((o) => o.status === "confirmed").length;

  const today = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-extrabold tracking-tight text-brown-800">
            Pedidos de Hoje
          </h1>
          <p className="mt-1 text-sm capitalize text-brown-700/60">{today}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline" onClick={() => void load()}>
            Atualizar
          </button>
          {state.orders.length > 0 ? (
            <>
              <a href="/api/print/today" className="btn btn-success">
                Baixar Produção
              </a>
              <button type="button" className="btn btn-outline-brown" onClick={() => void downloadBatch()}>
                Baixar Pedidos
              </button>
            </>
          ) : null}
        </div>
      </header>

      {searchResults === null ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Pedidos" value={state.orders.length} />
          <Stat label="Itens totais" value={totalItems} />
          <Stat label="Confirmados" value={confirmed} />
          <Stat label="Produtos" value={summaryNonZero.length} />
        </div>
      ) : null}

      <div className="card">
        <div className="flex items-center gap-2">
          <input
            type="tel"
            className="input flex-1"
            placeholder="Buscar por número (ex: 11999999999)"
            value={searchPhone}
            onChange={(e) => setSearchPhone(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void doSearch();
            }}
          />
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void doSearch()}
            disabled={searchPhone === ""}
          >
            Buscar
          </button>
          {searchResults !== null ? (
            <button type="button" className="btn btn-outline" onClick={clearSearch}>
              Limpar
            </button>
          ) : null}
        </div>
      </div>

      {searchResults === null && summaryNonZero.length > 0 ? (
        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-serif text-lg font-bold text-brown-800">
                Resumo de Produção
              </h2>
              <p className="text-xs text-brown-700/60">
                Total acumulado dos pedidos de hoje
              </p>
            </div>
            <span className="rounded-full border border-gold-300 bg-gold-100 px-3 py-1 text-xs font-bold text-gold-700">
              {summaryNonZero.length} produtos
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {summaryNonZero.map((i) => (
              <div
                key={i.id}
                className="flex items-center justify-between rounded-xl border-l-[3px] border-gold-600 bg-cream-200 px-4 py-2.5"
              >
                <span className="text-sm font-medium text-brown-700">{i.name}</span>
                <span className="font-serif text-xl font-extrabold text-brown-700">
                  {i.total}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {state.loading ? (
        <div className="py-16 text-center text-brown-700/60">Carregando pedidos...</div>
      ) : displayOrders.length > 0 ? (
        <div className="space-y-3">
          {displayOrders.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
        </div>
      ) : (
        <div className="py-16 text-center text-brown-700/60">
          {searchResults !== null
            ? "Nenhum pedido encontrado para este número."
            : "Nenhum pedido recebido hoje ainda."}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }): React.ReactElement {
  return (
    <div className="card flex items-center gap-4">
      <div className="flex-1">
        <div className="font-serif text-3xl font-extrabold leading-none text-brown-800">
          {value}
        </div>
        <div className="mt-1 text-xs font-semibold uppercase tracking-wider text-brown-700/60">
          {label}
        </div>
      </div>
    </div>
  );
}
