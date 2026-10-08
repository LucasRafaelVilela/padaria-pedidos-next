// Máquina de estados do pedido via WhatsApp. Independente do canal: devolve
// { reply, list? } e quem chama (webhook) decide como enviar.
//
// Portado 1:1 de app/Services/OrderConversationService.php do Laravel.

import { prisma } from "@/lib/db";
import { config } from "@/lib/config";
import { currentHour, todayIsoDate } from "@/lib/time";
import { logger, maskPhone } from "@/lib/logger";
import {
  clearConversation,
  getConversation,
  saveConversation,
} from "@/lib/whatsapp/conversation-store";
import {
  CATEGORY_KEYS,
  CATEGORY_LABEL,
  categoryLabel,
  type CategoryKey,
  type ConversationState,
  type HandleResult,
  type ListSpec,
  type ProductRef,
} from "@/lib/whatsapp/types";

const NUM_EMOJIS = [
  "1️⃣",
  "2️⃣",
  "3️⃣",
  "4️⃣",
  "5️⃣",
  "6️⃣",
  "7️⃣",
  "8️⃣",
  "9️⃣",
  "🔟",
] as const;

function phoneFromJid(from: string): string {
  // "5511...@c.us" ou "108...@lid" → só a parte antes do @.
  // Número puro da Cloud API ("5511...") permanece igual.
  const at = from.indexOf("@");
  return at === -1 ? from : from.slice(0, at);
}

function isWithinBusinessHours(): boolean {
  const h = currentHour();
  return h >= config.padaria.horarioInicio && h < config.padaria.horarioFim;
}

function emojiFor(i: number): string {
  return NUM_EMOJIS[i - 1] ?? `${i}.`;
}

function firstName(name: string | null): string {
  if (name === null) return "Cliente";
  const trimmed = name.trim();
  if (trimmed === "") return "Cliente";
  return trimmed.split(/\s+/)[0] ?? "Cliente";
}

async function upsertCustomer(
  phone: string,
  name: string | null,
): Promise<{ id: number; name: string | null; phone: string }> {
  const existing = await prisma.customer.findUnique({ where: { phone } });
  if (existing !== null) {
    if (existing.name === null && name !== null && name.trim() !== "") {
      return prisma.customer.update({
        where: { id: existing.id },
        data: { name },
      });
    }
    return existing;
  }
  return prisma.customer.create({
    data: { phone, name: name !== null && name.trim() !== "" ? name : null },
  });
}

function parseNumbers(input: string): number[] {
  const matches = input.match(/\d+/g) ?? [];
  const seen = new Set<number>();
  const out: number[] = [];
  for (const m of matches) {
    const n = Number.parseInt(m, 10);
    if (!Number.isFinite(n) || seen.has(n)) continue;
    seen.add(n);
    out.push(n);
  }
  return out;
}

// ─── Montagem de telas ────────────────────────────────────────────────────

async function buildCategoryMenu(
  phone: string,
  cartSoFar: Record<number, number>,
): Promise<HandleResult> {
  const counts = await prisma.product.groupBy({
    by: ["category"],
    where: { active: true },
    _count: { _all: true },
  });
  const countByCat = new Map<string, number>();
  for (const c of counts) countByCat.set(c.category, c._count._all);

  const catMap: Record<number, CategoryKey> = {};
  const rows: Array<{ id: string; title: string }> = [];
  const lines: string[] = [
    "Escolha as *categorias* que deseja pedir",
    "_(pode selecionar mais de uma):_\n",
  ];

  let i = 1;
  for (const key of CATEGORY_KEYS) {
    if ((countByCat.get(key) ?? 0) === 0) continue;
    const label = CATEGORY_LABEL[key];
    lines.push(`${emojiFor(i)} ${label}`);
    catMap[i] = key;
    rows.push({ id: `cat_${key}`, title: label });
    i += 1;
  }

  if (Object.keys(catMap).length === 0) {
    return {
      reply:
        "⏳ Sistema temporariamente indisponível. Tente novamente mais tarde.",
    };
  }

  const nextState: ConversationState = {
    step: "cat_select",
    cart: cartSoFar,
    catMap,
  };
  await saveConversation(phone, nextState);

  lines.push("\nDigite o(s) número(s) separados por vírgula");
  lines.push("_(pode escolher quantas quiser, sem limite)_");
  lines.push("Exemplo: *1* ou *1, 2, 3*");

  const list: ListSpec = {
    body: "Escolha a categoria que deseja pedir:",
    button: "Ver opções",
    title: "Cardápio",
    footer: "Selecione uma opção para continuar",
    sections: [{ title: "Categorias", rows }],
  };

  return { reply: lines.join("\n"), list };
}

function askQuantityPrompt(prod: ProductRef, remaining: number): string {
  let msg = `Quantas unidades de *${prod.name}*?\n\nDigite o número:`;
  if (remaining > 0) {
    msg += `\n\n_(faltam mais ${remaining} produto(s) depois deste)_`;
  }
  return msg;
}

async function renderCartSummaryPrompt(
  phone: string,
  cart: Record<number, number>,
): Promise<HandleResult> {
  const entries = Object.entries(cart);
  if (entries.length === 0) {
    return { reply: "Nenhum produto selecionado. Comece novamente." };
  }

  const ids = entries.map(([k]) => Number.parseInt(k, 10));
  const products = await prisma.product.findMany({
    where: { id: { in: ids } },
  });
  const nameById = new Map<number, string>();
  for (const p of products) nameById.set(p.id, p.name);

  const lines: string[] = ["Seu pedido:"];
  for (const [prodId, qty] of entries) {
    const id = Number.parseInt(prodId, 10);
    const nm = nameById.get(id) ?? "Produto";
    lines.push(`  • ${qty}x ${nm}`);
  }
  lines.push("");
  lines.push("Deseja adicionar mais?");
  lines.push("1️⃣ Sim");
  lines.push("2️⃣ Não (Finalizar)");

  await saveConversation(phone, { step: "prod_confirm", cart });
  return { reply: lines.join("\n") };
}

async function listProducts(
  phone: string,
  conv: Extract<ConversationState, { step: "prod_list" | "qty_input" }>,
  unavailable: boolean,
): Promise<HandleResult> {
  const products = await prisma.product.findMany({
    where: { active: true, category: { in: conv.selectedCats } },
    orderBy: { sortOrder: "asc" },
  });

  const prodMap: Record<number, ProductRef> = {};
  const header = unavailable
    ? "❌ Esse produto não está disponível. Escolha um número da lista:\n"
    : "*Escolha os produtos:*\n";
  const lines: string[] = [header];

  const showHeaders = conv.selectedCats.length > 1;
  let i = 1;

  for (const catKey of CATEGORY_KEYS) {
    const items = products.filter((p) => p.category === catKey);
    if (items.length === 0) continue;

    if (showHeaders) {
      lines.push(`\n*${CATEGORY_LABEL[catKey]}*`);
    }
    for (const p of items) {
      lines.push(`${emojiFor(i)} ${p.name}`);
      prodMap[i] = { id: p.id, name: p.name };
      i += 1;
    }
  }

  if (Object.keys(prodMap).length === 0) {
    return { reply: "Nenhum produto disponível nessa categoria." };
  }

  lines.push("\nDigite o(s) número(s) do(s) produto(s) que deseja");
  lines.push("_(pode escolher mais de um):_");
  lines.push("Exemplo: *1* ou *1, 2, 3*");

  await saveConversation(phone, {
    step: "prod_list",
    cart: conv.cart,
    selectedCats: conv.selectedCats,
    prodMap,
  });

  return { reply: lines.join("\n") };
}

// ─── Steps ────────────────────────────────────────────────────────────────

async function stepStart(
  phone: string,
  firstN: string,
  cart: Record<number, number>,
): Promise<HandleResult> {
  const greeting = `Olá, *${firstN}*! Seja bem-vindo(a) à ${config.padaria.nome}!\n\n`;
  const menu = await buildCategoryMenu(phone, cart);
  if (menu.reply !== null) {
    menu.reply = greeting + menu.reply;
  }
  return menu;
}

async function stepCatSelect(
  phone: string,
  conv: Extract<ConversationState, { step: "cat_select" }>,
  input: string,
): Promise<HandleResult> {
  const numbers = parseNumbers(input);
  const selectedCats: CategoryKey[] = [];
  for (const n of numbers) {
    const cat = conv.catMap[n];
    if (cat !== undefined) selectedCats.push(cat);
  }

  if (selectedCats.length === 0) {
    return {
      reply:
        "❌ Categoria não disponível. Digite o número de uma categoria da lista.\nExemplo: *1* ou *1, 2, 3*",
    };
  }

  const next: Extract<ConversationState, { step: "prod_list" }> = {
    step: "prod_list",
    cart: conv.cart,
    selectedCats,
    prodMap: {},
  };
  return listProducts(phone, next, false);
}

async function stepProdList(
  phone: string,
  conv: Extract<ConversationState, { step: "prod_list" }>,
  input: string,
): Promise<HandleResult> {
  const hasDigit = /\d/.test(input);
  const hasMap = Object.keys(conv.prodMap).length > 0;

  if (hasDigit && hasMap) {
    const numbers = parseNumbers(input);
    const selected: ProductRef[] = [];
    for (const n of numbers) {
      const p = conv.prodMap[n];
      if (p !== undefined) selected.push(p);
    }

    if (selected.length > 0) {
      const queue = selected.slice();
      const first = queue.shift();
      if (first === undefined) {
        return { reply: "Nenhum produto selecionado. Comece novamente." };
      }

      const next: Extract<ConversationState, { step: "qty_input" }> = {
        step: "qty_input",
        cart: conv.cart,
        selectedCats: conv.selectedCats,
        prodMap: conv.prodMap,
        selectedProd: first,
        pendingProds: queue,
        waitingQtyFor: true,
      };
      await saveConversation(phone, next);
      return { reply: askQuantityPrompt(first, queue.length) };
    }

    // Nenhum número válido → reexibe lista marcando "indisponível".
    return listProducts(phone, conv, true);
  }

  // (Re)constrói a listagem.
  return listProducts(phone, conv, false);
}

async function stepQtyInput(
  phone: string,
  conv: Extract<ConversationState, { step: "qty_input" }>,
  input: string,
): Promise<HandleResult> {
  const trimmed = input.trim();
  if (!/^\d+$/.test(trimmed)) {
    return { reply: "Por favor, digite apenas um número.\nExemplo: *50*" };
  }

  const qty = Number.parseInt(trimmed, 10);
  if (qty < 1 || qty > 10000) {
    return {
      reply: "Quantidade inválida, digite um número entre 1 e 10.000.",
    };
  }

  const cart = { ...conv.cart };
  cart[conv.selectedProd.id] = (cart[conv.selectedProd.id] ?? 0) + qty;

  if (conv.pendingProds.length > 0) {
    const next = conv.pendingProds[0];
    if (next === undefined) {
      return renderCartSummaryPrompt(phone, cart);
    }
    const rest = conv.pendingProds.slice(1);
    const nextState: Extract<ConversationState, { step: "qty_input" }> = {
      step: "qty_input",
      cart,
      selectedCats: conv.selectedCats,
      prodMap: conv.prodMap,
      selectedProd: next,
      pendingProds: rest,
      waitingQtyFor: true,
    };
    await saveConversation(phone, nextState);
    return { reply: askQuantityPrompt(next, rest.length) };
  }

  return renderCartSummaryPrompt(phone, cart);
}

async function stepProdConfirm(
  phone: string,
  conv: Extract<ConversationState, { step: "prod_confirm" }>,
  input: string,
  customerName: string | null,
): Promise<HandleResult> {
  const normalized = input.trim().toLowerCase();

  if (normalized === "1" || normalized === "sim" || normalized === "s") {
    return buildCategoryMenu(phone, conv.cart);
  }

  if (normalized === "2" || normalized === "nao" || normalized === "não" || normalized === "n") {
    if (Object.keys(conv.cart).length === 0) {
      return { reply: "Nenhum produto selecionado. Comece novamente." };
    }
    return finalize(phone, conv.cart, customerName);
  }

  return {
    reply:
      "Não entendi. Digite 1 para adicionar mais itens ou 2 para finalizar o pedido.",
  };
}

async function finalize(
  phone: string,
  cart: Record<number, number>,
  name: string | null,
): Promise<HandleResult> {
  try {
    const customer = await upsertCustomer(phone, name);
    const firstN = firstName(customer.name);

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          customerId: customer.id,
          orderDate: new Date(`${todayIsoDate()}T00:00:00.000Z`),
          status: "confirmed",
          rawMessage: "Pedido via menu interativo",
        },
      });
      await tx.orderItem.createMany({
        data: Object.entries(cart).map(([pid, qty]) => ({
          orderId: created.id,
          productId: Number.parseInt(pid, 10),
          quantity: qty,
        })),
      });
      return created;
    });

    await clearConversation(phone);
    logger.info("Order created", {
      orderId: order.id,
      customer: maskPhone(phone),
    });

    const items = await prisma.orderItem.findMany({
      where: { orderId: order.id },
      include: { product: true },
    });

    const lines: string[] = [`*Pedido confirmado, ${firstN}!*\n`];
    const grouped = new Map<string, typeof items>();
    for (const it of items) {
      const list = grouped.get(it.product.category) ?? [];
      list.push(it);
      grouped.set(it.product.category, list);
    }
    for (const [cat, list] of grouped.entries()) {
      lines.push(`*${categoryLabel(cat)}*`);
      for (const it of list) {
        lines.push(`  • ${it.quantity}x ${it.product.name}`);
      }
    }

    const [yy, mm, dd] = todayIsoDate().split("-");
    lines.push(`\n${dd}/${mm}/${yy} — Pedido #${order.id}`);
    lines.push("\nObrigado! Até a próxima.");

    return { reply: lines.join("\n") };
  } catch (e: unknown) {
    logger.error("Failed to create order", {
      phone: maskPhone(phone),
      error: e instanceof Error ? e.message : String(e),
    });
    return {
      reply:
        "Ocorreu um erro ao registrar seu pedido. Tente novamente ou entre em contato.",
    };
  }
}

// ─── Entry point ──────────────────────────────────────────────────────────

export async function handle(
  from: string,
  rawText: string,
  name: string | null,
  selectedId: string | null,
): Promise<HandleResult> {
  const phone = phoneFromJid(from);

  if (!isWithinBusinessHours()) {
    await clearConversation(phone);
    const { horarioInicio: ini, horarioFim: fim } = config.padaria;
    return {
      reply: `Desculpe! 🕐\n\nNosso atendimento é das *${ini}h às ${fim}h*.\n\nVolte amanhã a partir das *${ini}h da manhã*! ☀️`,
    };
  }

  const existing = (await getConversation(phone)) ?? {
    step: "start" as const,
    cart: {},
  };
  let text = rawText.toLowerCase().trim();

  if (text === "cancelar" || text === "cancel" || text === "sair") {
    await clearConversation(phone);
    return { reply: "Pedido cancelado. Se precisar é só chamar!" };
  }

  const customer = await upsertCustomer(phone, name);
  const firstN = firstName(customer.name);

  // Seleção via lista interativa: id "cat_<key>" vira o índice numérico.
  if (
    selectedId !== null &&
    existing.step === "cat_select" &&
    (existing.catMap !== undefined)
  ) {
    const catKey = selectedId.startsWith("cat_")
      ? selectedId.slice(4)
      : selectedId;
    const found = Object.entries(existing.catMap).find(
      ([, v]) => v === catKey,
    );
    if (found !== undefined) {
      text = found[0];
    }
  }

  switch (existing.step) {
    case "start":
      return stepStart(phone, firstN, existing.cart);
    case "cat_select":
      return stepCatSelect(phone, existing, text);
    case "prod_list":
      return stepProdList(phone, existing, text);
    case "qty_input":
      return stepQtyInput(phone, existing, text);
    case "prod_confirm":
      return stepProdConfirm(phone, existing, text, name);
    default: {
      // Exhaustive
      const _never: never = existing;
      void _never;
      return stepStart(phone, firstN, {});
    }
  }
}
