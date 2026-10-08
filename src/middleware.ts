// Middleware do Next: protege rotas de painel/API privadas.
// Executa no edge, então usamos jose (compatível) e cheque de cookie direto.

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE = "panel_session";

// Rotas de API protegidas (precisam de sessão).
const PROTECTED_API = [
  "/api/orders",
  "/api/products",
  "/api/print",
];

// Rotas de página protegidas.
const PROTECTED_PAGE = [
  "/",
  "/historico",
  "/pedidos",
];

function isProtectedApi(pathname: string): boolean {
  return PROTECTED_API.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function isProtectedPage(pathname: string): boolean {
  if (pathname === "/") return true;
  return PROTECTED_PAGE.some((p) => p !== "/" && pathname.startsWith(p));
}

async function sessionValid(token: string | undefined): Promise<boolean> {
  if (token === undefined || token === "") return false;
  const secret = process.env["SESSION_SECRET"];
  if (secret === undefined || secret === "") return false;
  try {
    const key = new TextEncoder().encode(secret);
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    return payload.sub === "panel";
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest): Promise<NextResponse> {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(COOKIE)?.value;

  if (isProtectedApi(pathname)) {
    const ok = await sessionValid(token);
    if (!ok) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    return NextResponse.next();
  }

  if (pathname === "/login") {
    const ok = await sessionValid(token);
    if (ok) {
      const url = req.nextUrl.clone();
      url.pathname = "/";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (isProtectedPage(pathname)) {
    const ok = await sessionValid(token);
    if (!ok) {
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)).*)",
  ],
};
