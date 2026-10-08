// Configuração centralizada e tipada. Lê do process.env e falha cedo quando
// um segredo obrigatório estiver faltando em produção.

function required(name: string): string {
  const v = process.env[name];
  if (v === undefined || v === "") {
    throw new Error(`Variável de ambiente obrigatória ausente: ${name}`);
  }
  return v;
}

function optional(name: string, fallback = ""): string {
  const v = process.env[name];
  return v === undefined ? fallback : v;
}

function int(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n : fallback;
}

function bool(name: string, fallback: boolean): boolean {
  const raw = process.env[name];
  if (raw === undefined) return fallback;
  return raw === "1" || raw.toLowerCase() === "true";
}

export const config = {
  padaria: {
    nome: optional("PADARIA_NOME", "Padaria"),
    legenda: optional("PADARIA_LEGENDA", ""),
    horarioInicio: int("PADARIA_HORARIO_INICIO", 6),
    horarioFim: int("PADARIA_HORARIO_FIM", 11),
  },
  timezone: optional("APP_TIMEZONE", "America/Sao_Paulo"),
  session: {
    cookieName: "panel_session",
    maxAgeSeconds: 60 * 60 * 8, // 8h
    getSecret(): string {
      return required("SESSION_SECRET");
    },
  },
  panel: {
    getPasswordHash(): string {
      return required("PANEL_PASSWORD_HASH");
    },
  },
  whatsappCloud: {
    apiVersion: optional("WHATSAPP_API_VERSION", "v21.0"),
    useInteractiveList: bool("WHATSAPP_USE_INTERACTIVE_LIST", false),
    getToken(): string {
      return required("WHATSAPP_CLOUD_API_TOKEN");
    },
    getPhoneNumberId(): string {
      return required("WHATSAPP_PHONE_NUMBER_ID");
    },
    getAppSecret(): string {
      return required("WHATSAPP_APP_SECRET");
    },
    getVerifyToken(): string {
      return required("WHATSAPP_WEBHOOK_VERIFY_TOKEN");
    },
    isConfigured(): boolean {
      return (
        optional("WHATSAPP_CLOUD_API_TOKEN") !== "" &&
        optional("WHATSAPP_PHONE_NUMBER_ID") !== ""
      );
    },
  },
  redis: {
    getUrl(): string {
      return required("UPSTASH_REDIS_REST_URL");
    },
    getToken(): string {
      return required("UPSTASH_REDIS_REST_TOKEN");
    },
    isConfigured(): boolean {
      return (
        optional("UPSTASH_REDIS_REST_URL") !== "" &&
        optional("UPSTASH_REDIS_REST_TOKEN") !== ""
      );
    },
  },
} as const;
