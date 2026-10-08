import { PrismaClient } from "@prisma/client";

// Singleton do Prisma. Em dev o Next recarrega módulos entre requests, o que
// faria vazar conexões. Guardamos a instância em globalThis para reutilizar.

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export const prisma: PrismaClient =
  globalThis.__prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__prisma = prisma;
}
