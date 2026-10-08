// PDF de produção — cada pedido numa página separada.
// Nunca soma pedido de um cliente com o de outro.

import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  renderToStream,
} from "@react-pdf/renderer";
import React from "react";
import { formatHm } from "@/lib/time";

type OrderForPdf = {
  id: number;
  createdAt: Date;
  customer: { name: string | null; phone: string };
  items: Array<{
    quantity: number;
    product: { name: string; sortOrder: number };
  }>;
};

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 10, fontFamily: "Helvetica" },
  header: {
    textAlign: "center",
    borderBottomWidth: 2,
    borderBottomColor: "#000",
    paddingBottom: 6,
    marginBottom: 10,
  },
  date: { fontSize: 12, fontWeight: 700 },
  title: { fontSize: 15, fontWeight: 700, marginTop: 3 },
  custBox: {
    backgroundColor: "#f7f7f7",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 4,
    padding: 8,
    marginBottom: 12,
  },
  custName: { fontSize: 13, fontWeight: 700 },
  custMeta: { fontSize: 9, color: "#555", marginTop: 3 },
  row: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  rowAlt: { backgroundColor: "#fffff0" },
  thead: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#000",
    backgroundColor: "#f0f0f0",
    padding: 4,
  },
  colName: { flex: 1, fontSize: 10 },
  colQty: { width: 60, textAlign: "right", fontSize: 11, fontWeight: 700 },
  thName: { flex: 1, fontSize: 9, fontWeight: 700 },
  thQty: { width: 60, textAlign: "right", fontSize: 9, fontWeight: 700 },
  footer: {
    marginTop: 18,
    borderTopWidth: 1,
    borderTopColor: "#ccc",
    paddingTop: 6,
    fontSize: 8,
    color: "#555",
    textAlign: "right",
  },
  empty: { textAlign: "center", marginTop: 40, fontSize: 12, color: "#555" },
});

function ProductionPage({
  date,
  order,
  index,
  total,
}: {
  date: string;
  order: OrderForPdf;
  index: number;
  total: number;
}): React.ReactElement {
  const items = [...order.items].sort(
    (a, b) => (a.product.sortOrder ?? 999) - (b.product.sortOrder ?? 999),
  );
  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.date}>{date}</Text>
        <Text style={styles.title}>PRODUÇÃO — PEDIDO #{order.id}</Text>
      </View>
      <View style={styles.custBox}>
        <Text style={styles.custName}>{order.customer.name ?? "Sem nome"}</Text>
        <Text style={styles.custMeta}>
          Telefone: {order.customer.phone} · Horário: {formatHm(order.createdAt)}
        </Text>
      </View>
      <View style={styles.thead}>
        <Text style={styles.thName}>PRODUTO</Text>
        <Text style={styles.thQty}>QTDE</Text>
      </View>
      {items.map((it, i) => (
        <View
          key={i}
          style={i % 2 === 0 ? { ...styles.row, ...styles.rowAlt } : styles.row}
        >
          <Text style={styles.colName}>{it.product.name}</Text>
          <Text style={styles.colQty}>{it.quantity}</Text>
        </View>
      ))}
      <Text style={styles.footer}>
        Cliente {index} de {total} — gerado em {formatHm(new Date())}
      </Text>
    </Page>
  );
}

export function ProductionDoc({
  date,
  orders,
}: {
  date: string;
  orders: OrderForPdf[];
}): React.ReactElement {
  if (orders.length === 0) {
    return (
      <Document>
        <Page size="A4" style={styles.page}>
          <View style={styles.header}>
            <Text style={styles.date}>{date}</Text>
            <Text style={styles.title}>PRODUÇÃO MANHÃ — PÃES</Text>
          </View>
          <Text style={styles.empty}>Nenhum pedido para esta data.</Text>
        </Page>
      </Document>
    );
  }
  return (
    <Document>
      {orders.map((o, i) => (
        <ProductionPage
          key={o.id}
          date={date}
          order={o}
          index={i + 1}
          total={orders.length}
        />
      ))}
    </Document>
  );
}

export async function renderProductionPdf(
  date: string,
  orders: OrderForPdf[],
): Promise<Buffer> {
  const stream = await renderToStream(
    <ProductionDoc date={date} orders={orders} />,
  );
  const chunks: Buffer[] = [];
  for await (const chunk of stream as unknown as AsyncIterable<Buffer | string>) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}
