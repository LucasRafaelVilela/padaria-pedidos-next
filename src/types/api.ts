// Tipos consumidos pelos componentes do painel.
// Espelham os DTOs retornados pelas rotas da API.

export type OrderDTO = {
  id: number;
  order_date: string;
  order_date_formatted: string;
  status: "pending" | "confirmed" | "cancelled" | string;
  raw_message: string | null;
  created_at: string;
  customer: {
    id: number;
    phone: string;
    name: string | null;
    phone_formatted: string;
  };
  items: Array<{
    id: number;
    quantity: number;
    product: { id: number; name: string; category: string };
  }>;
};

export type SummaryItemDTO = {
  id: number;
  name: string;
  category: string;
  sortOrder: number;
  total: number;
};

export type SummaryResponse = {
  date: string;
  grouped: Record<string, SummaryItemDTO[]>;
};

export type HistoryResponse = {
  data: Record<string, OrderDTO[]>;
  current_page: number;
  last_page: number;
  total: number;
};
