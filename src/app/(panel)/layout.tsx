import { Nav } from "@/components/Nav";
import { config } from "@/lib/config";

export default function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <>
      <Nav padariaNome={config.padaria.nome} />
      <main className="mx-auto w-full max-w-6xl flex-1 p-6">{children}</main>
      <footer className="mt-auto border-t border-cream-300 bg-cream-200 py-4 text-center text-xs tracking-wider text-brown-700/40">
        {config.padaria.nome}
        {config.padaria.legenda !== "" ? ` · ${config.padaria.legenda}` : ""}
      </footer>
    </>
  );
}
