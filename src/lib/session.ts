// Sessão do painel via JWT em cookie httpOnly. Mantém o modelo do Laravel
// (sem usuários, apenas um booleano "autenticado"), mas serverless-friendly.

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { config } from "@/lib/config";

const COOKIE = config.session.cookieName;

type SessionPayload = {
  sub: "panel";
  v: 1;
};

function secret(): Uint8Array {
  return new TextEncoder().encode(config.session.getSecret());
}

export async function issueSession(): Promise<void> {
  const token = await new SignJWT({ v: 1 })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("panel")
    .setIssuedAt()
    .setExpirationTime(`${config.session.maxAgeSeconds}s`)
    .sign(secret());

  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: config.session.maxAgeSeconds,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function readSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token === undefined || token === "") return null;

  try {
    const { payload } = await jwtVerify(token, secret(), {
      algorithms: ["HS256"],
    });
    if (payload.sub !== "panel") return null;
    return { sub: "panel", v: 1 };
  } catch {
    return null;
  }
}

export async function isAuthenticated(): Promise<boolean> {
  return (await readSession()) !== null;
}

// Variante usada no middleware (que já tem Request pronto, sem cookies()).
export async function verifyTokenString(token: string): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, secret(), {
      algorithms: ["HS256"],
    });
    return payload.sub === "panel";
  } catch {
    return false;
  }
}
