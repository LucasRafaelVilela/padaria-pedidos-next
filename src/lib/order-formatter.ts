// Transforma pedido do Prisma no DTO consumido pela UI (equivalente ao
// OrderController::formatOrder no Laravel).

import { formatBr, formatHm, formatIsoDate } from "@/lib/time";
import { formatBrPhone } from "@/lib/phone";

type Loaded = {
  id: number;
  orderDate: Date;
  status: string;
  rawMessage: string | null;
  createdAt: Date;
  customer: { id: number; phone: string; name: string | null };
  items: Array<{
    id: number;
    quantity: number;
    product: { id: number; name: string; category: string };
  }>;
};

export type OrderDTO = ReturnType<typeof formatOrder>;

export function formatOrder(o: Loaded) {
  return {
    id: o.id,
    order_date: formatIsoDate(o.orderDate),
    order_date_formatted: formatBr(o.orderDate),
    status: o.status,
    raw_message: o.rawMessage,
    created_at: formatHm(o.createdAt),
    customer: {
      id: o.customer.id,
      phone: o.customer.phone,
      name: o.customer.name,
      phone_formatted: formatBrPhone(o.customer.phone),
    },
    items: o.items.map((item) => ({
      id: item.id,
      quantity: item.quantity,
      product: {
        id: item.product.id,
        name: item.product.name,
        category: item.product.category,
      },
    })),
  };
}
