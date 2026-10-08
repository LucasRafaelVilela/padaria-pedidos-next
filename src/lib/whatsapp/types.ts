// Tipos compartilhados da camada de WhatsApp.

export const CATEGORY_KEYS = [
  "hamburguer",
  "hotdog",
  "brioche",
  "baguete",
  "paodesal",
  "especial",
] as const;

export type CategoryKey = (typeof CATEGORY_KEYS)[number];

export const CATEGORY_LABEL: Record<CategoryKey, string> = {
  hamburguer: "Hamburguer",
  hotdog: "Hot Dog",
  brioche: "Brioche",
  baguete: "Baguete",
  paodesal: "Pão de Sal",
  especial: "Especial",
};

export function categoryLabel(c: string): string {
  if ((CATEGORY_KEYS as readonly string[]).includes(c)) {
    return CATEGORY_LABEL[c as CategoryKey];
  }
  return c.charAt(0).toUpperCase() + c.slice(1);
}

export type ListRow = { id: string; title: string };
export type ListSection = { title: string; rows: ListRow[] };
export type ListSpec = {
  body: string;
  button: string;
  title: string;
  footer: string;
  sections: ListSection[];
};

export type HandleResult = {
  reply: string | null;
  list?: ListSpec;
};

export type ProductRef = { id: number; name: string };

// Estados da máquina.
export type ConversationState =
  | { step: "start"; cart: Record<number, number> }
  | {
      step: "cat_select";
      cart: Record<number, number>;
      catMap: Record<number, CategoryKey>;
    }
  | {
      step: "prod_list";
      cart: Record<number, number>;
      catMap?: Record<number, CategoryKey>;
      selectedCats: CategoryKey[];
      prodMap: Record<number, ProductRef>;
    }
  | {
      step: "qty_input";
      cart: Record<number, number>;
      catMap?: Record<number, CategoryKey>;
      selectedCats: CategoryKey[];
      prodMap: Record<number, ProductRef>;
      selectedProd: ProductRef;
      pendingProds: ProductRef[];
      waitingQtyFor: true;
    }
  | {
      step: "prod_confirm";
      cart: Record<number, number>;
    };

export type IncomingMessage = {
  from: string;
  text: string;
  name: string | null;
  selectedId: string | null;
};
