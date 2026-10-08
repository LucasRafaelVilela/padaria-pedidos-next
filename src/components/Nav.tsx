"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export function Nav({ padariaNome }: { padariaNome: string }): React.ReactElement {
  const pathname = usePathname();
  const router = useRouter();

  async function logout(): Promise<void> {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const linkCls = (href: string): string => {
    const active =
      href === "/" ? pathname === "/" : pathname.startsWith(href);
    const base =
      "flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors";
    return active
      ? `${base} bg-gold-300/20 text-gold-300`
      : `${base} text-white/70 hover:bg-gold-300/10 hover:text-gold-300`;
  };

  return (
    <nav className="sticky top-0 z-50 flex h-16 items-center justify-between border-b-2 border-gold-600 bg-gradient-to-br from-brown-900 via-brown-800 to-brown-700 px-7 shadow-md">
      <Link href="/" className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 text-xl shadow-md">
          🌾
        </div>
        <span className="font-serif text-xl font-extrabold text-white">
          {padariaNome}
        </span>
      </Link>
      <div className="flex items-center gap-1">
        <Link href="/" className={linkCls("/")}>
          Hoje
        </Link>
        <Link href="/historico" className={linkCls("/historico")}>
          Histórico
        </Link>
        <button type="button" onClick={logout} className={linkCls("/__sair")}>
          Sair
        </button>
      </div>
    </nav>
  );
}
