import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type Seed = { name: string; category: string; sortOrder: number };

const products: ReadonlyArray<Seed> = [
  // ========== HAMBURGUER ==========
  { name: "HAMBURGUER 15G - COM GERGELIM", category: "hamburguer", sortOrder: 1 },
  { name: "HAMBURGUER 25G", category: "hamburguer", sortOrder: 2 },
  { name: "HAMBURGUER 25G C/ GERGELIM", category: "hamburguer", sortOrder: 3 },
  { name: "HAMBURGUER 30G", category: "hamburguer", sortOrder: 4 },
  { name: "HAMBURGUER 50G", category: "hamburguer", sortOrder: 5 },
  { name: "HAMBURGUER 50G (ANILHA) NÃO DEIXAR SAIR", category: "hamburguer", sortOrder: 6 },
  { name: "HAMBURGUER 60G", category: "hamburguer", sortOrder: 7 },
  { name: "HAMBURGUER 60G (ANILHA) NÃO DEIXAR SAIR", category: "hamburguer", sortOrder: 8 },
  { name: "HAMBURGUER 60G C/ GERGELIM", category: "hamburguer", sortOrder: 9 },
  { name: "HAMBURGUER 70G", category: "hamburguer", sortOrder: 10 },
  { name: "HAMBURGUER 70G C/ GERGELIM", category: "hamburguer", sortOrder: 11 },
  { name: "HAMBURGUER 80G", category: "hamburguer", sortOrder: 12 },
  { name: "HAMBURGUER 90G", category: "hamburguer", sortOrder: 13 },
  { name: "HAMBURGUER 100G", category: "hamburguer", sortOrder: 14 },
  { name: "HAMBURGUER 100G C/ GERGELIM", category: "hamburguer", sortOrder: 15 },

  // ========== HOT DOG ==========
  { name: "P. HOT DOG 17 CM", category: "hotdog", sortOrder: 20 },
  { name: "P. HOT DOG 40 GR", category: "hotdog", sortOrder: 21 },
  { name: "P. HOT DOG 50 GR", category: "hotdog", sortOrder: 22 },
  { name: "P. HOT DOG 70 GR", category: "hotdog", sortOrder: 23 },
  { name: "P. HOT DOG 100 GR", category: "hotdog", sortOrder: 24 },
  { name: "P. HOT DOG 120 GR 23 CM", category: "hotdog", sortOrder: 25 },
  { name: "P. HOT DOG 70 GR C/ QUEIJO PARMESÃO 15 CM", category: "hotdog", sortOrder: 26 },
  { name: "HOT DOG 30 GR", category: "hotdog", sortOrder: 27 },

  // ========== ESPECIAL ==========
  { name: "PÃO DE SONHO 30 GR", category: "especial", sortOrder: 30 },

  // ========== BAGUETE ==========
  { name: "BAGUETE SEMI ITALIANA 20 CM (CIABATTA)", category: "baguete", sortOrder: 40 },
  { name: "BAGUETE SEMI ITALIANA 70 GR", category: "baguete", sortOrder: 41 },
  { name: "BAGUETE NA MASSA DO BRIOCHE 70 GR", category: "baguete", sortOrder: 42 },

  // ========== PÃO DE SAL ==========
  { name: "PÃO DE SAL REDONDO DE 60 GR", category: "paodesal", sortOrder: 50 },
  {
    name: "PÃO 15CM COMP. C/ 7CM LARG. PONTAS FINAS C/ QUEIJO (PÃO DO BARBA)",
    category: "paodesal",
    sortOrder: 51,
  },
  { name: "BAGUETE DE SAL - 150G", category: "paodesal", sortOrder: 52 },
  { name: "BAGUETE DE SAL 1 IGUAL LOJA - 300G", category: "paodesal", sortOrder: 53 },
  { name: "BAGUETE SAL C/ QUEIJO PARMESÃO (15 CM)", category: "paodesal", sortOrder: 54 },
  { name: "BAGUETE DE SAL (15 CM)", category: "paodesal", sortOrder: 55 },
  { name: "PANHOCA ITALIANA 320 GR", category: "paodesal", sortOrder: 56 },

  // ========== BRIOCHE ==========
  { name: "BRIOCHE 15G", category: "brioche", sortOrder: 60 },
  { name: "BRIOCHE 25G C/ GERGELIM", category: "brioche", sortOrder: 61 },
  { name: "BRIOCHE 30G", category: "brioche", sortOrder: 62 },
  { name: "BRIOCHE 30G - TOPO PINTADO NA BOMBA", category: "brioche", sortOrder: 63 },
  { name: "BRIOCHE 50G", category: "brioche", sortOrder: 64 },
  { name: "BRIOCHE 60G", category: "brioche", sortOrder: 65 },
  { name: "BRIOCHE 60G C/ GERGELIM", category: "brioche", sortOrder: 66 },
  { name: "BRIOCHE 60G - TOPO PINTADO NA BOMBA - ANILHA", category: "brioche", sortOrder: 67 },
  { name: "BRIOCHE 69G - TOPO PINTADO NA BOMBA C/ GERGELIM", category: "brioche", sortOrder: 68 },
  { name: "BRIOCHE 70G", category: "brioche", sortOrder: 69 },
  { name: "BRIOCHE 70G C/ GERGELIM", category: "brioche", sortOrder: 70 },
  { name: "BRIOCHE 70G - ANILHA", category: "brioche", sortOrder: 71 },
  { name: "BRIOCHE 80G", category: "brioche", sortOrder: 72 },
  { name: "BRIOCHE 90G", category: "brioche", sortOrder: 73 },
  { name: "BRIOCHE 100G", category: "brioche", sortOrder: 74 },
  { name: "BRIOCHE 200G", category: "brioche", sortOrder: 75 },
];

async function main(): Promise<void> {
  for (const p of products) {
    await prisma.product.upsert({
      where: { name: p.name },
      create: { ...p, unit: "un", active: true },
      update: { category: p.category, sortOrder: p.sortOrder },
    });
  }
  console.log(`Seed OK: ${products.length} produtos.`);
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
