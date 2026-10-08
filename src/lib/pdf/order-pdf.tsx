// PDF de um pedido individual.

import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  renderToStream,
} from "@react-pdf/renderer";
import React from "react";
import { formatBr, formatHm } from "@/lib/time";

type OrderForPdf = {
  id: number;
  orderDate: Date;
  rawMessage: string | null;
  createdAt: Date;
  customer: { name: string | null; phone: string };
  items: Array<{ quantity: number; product: { name: string } }>;
};

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 10, fontFamily: "Helvetica" },
  header: {
    borderBottomWidth: 2,
    borderBottomColor: "#000",
    paddingBottom: 8,
    marginBottom: 12,
  },
  title: { fontSize: 12, fontWeight: 700 },
  section: { fontSize: 10, marginTop: 2 },
  custBox: {
    backgroundColor: "#f7f7f7",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 4,
    padding: 8,
    marginBottom: 12,
  },
  label: { fontSize: 8, color: "#666", textTransform: "uppercase" },
  value: { fontSize: 11, fontWeight: 700, marginTop: 1 },
  thead: {
    flexDirection: "row",
    backgroundColor: "#222",
    padding: 5,
  },
  th: { color: "#fff", fontSize: 9, fontWeight: 700, flex: 1 },
  thQty: { color: "#fff", fontSize: 9, fontWeight: 700, width: 60, textAlign: "center" },
  row: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    padding: 5,
  },
  rowAlt: { backgroundColor: "#f9f9f9" },
  tdName: { flex: 1, fontSize: 9 },
  tdQty: { width: 60, fontSize: 11, fontWeight: 700, textAlign: "center" },
  raw: {
    marginTop: 12,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#ccc",
    fontSize: 8,
    color: "#666",
  },
  footer: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#ccc",
    paddingTop: 6,
    fontSize: 8,
    color: "#777",
  },
});

export function OrderDoc({
  order,
}: {
  order: OrderForPdf;
}): React.ReactElement {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>
            {formatBr(order.orderDate)} — PEDIDO #{order.id}
          </Text>
          <Text style={styles.section}>PÃES — PEDIDO INDIVIDUAL</Text>
        </View>

        <View style={styles.custBox}>
          <Text style={styles.label}>Cliente</Text>
          <Text style={styles.value}>{order.customer.name ?? "Sem nome"}</Text>
          <Text style={{ marginTop: 4, fontSize: 9 }}>
            <Text style={styles.label}>Telefone: </Text>
            <Text style={{ fontWeight: 700 }}>{order.customer.phone}</Text>
            {"   "}
            <Text style={styles.label}>Horário: </Text>
            <Text style={{ fontWeight: 700 }}>{formatHm(order.createdAt)}</Text>
          </Text>
        </View>

        <View style={styles.thead}>
          <Text style={styles.th}>PRODUTO</Text>
          <Text style={styles.thQty}>QTDE</Text>
        </View>

        {order.items.map((it, i) => (
          <View key={i} style={i % 2 === 1 ? { ...styles.row, ...styles.rowAlt } : styles.row}>
            <Text style={styles.tdName}>{it.product.name}</Text>
            <Text style={styles.tdQty}>{it.quantity}</Text>
          </View>
        ))}

        {order.rawMessage !== null && order.rawMessage !== "" ? (
          <View style={styles.raw}>
            <Text style={{ fontWeight: 700 }}>Mensagem original:</Text>
            <Text>{order.rawMessage}</Text>
          </View>
        ) : null}

        <Text style={styles.footer}>
          Gerado em {formatBr(new Date())} {formatHm(new Date())} — Sistema Pedidos Padaria
        </Text>
      </Page>
    </Document>
  );
}

export async function renderOrderPdf(order: OrderForPdf): Promise<Buffer> {
  const stream = await renderToStream(<OrderDoc order={order} />);
  const chunks: Buffer[] = [];
  for await (const chunk of stream as unknown as AsyncIterable<Buffer | string>) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}
