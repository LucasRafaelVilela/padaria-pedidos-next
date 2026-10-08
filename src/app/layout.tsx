import type { Metadata } from "next";
import { config } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  title: `${config.padaria.nome} — Pedidos`,
  description: "Painel de pedidos via WhatsApp",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <html lang="pt-BR">
      <body className="flex min-h-screen flex-col">{children}</body>
    </html>
  );
}
