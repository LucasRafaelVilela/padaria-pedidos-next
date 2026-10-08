import bcrypt from "bcryptjs";
import { config } from "@/lib/config";

// Confere a senha do painel contra o hash bcrypt em PANEL_PASSWORD_HASH.
// Fail-closed: sem hash configurado → sempre nega.
export async function verifyPanelPassword(input: string): Promise<boolean> {
  const hash = (process.env["PANEL_PASSWORD_HASH"] ?? "").trim();
  if (hash === "") return false;
  try {
    return await bcrypt.compare(input, hash);
  } catch {
    return false;
  }
}

// Helper só p/ uso em scripts locais (não importar em route handlers).
export async function hashPassword(input: string): Promise<string> {
  return bcrypt.hash(input, 10);
}

export const panelConfigured = (): boolean =>
  (process.env["PANEL_PASSWORD_HASH"] ?? "") !== "";

// Reexport p/ não precisar importar config em todo canto
export const sessionMaxAgeSeconds = config.session.maxAgeSeconds;
