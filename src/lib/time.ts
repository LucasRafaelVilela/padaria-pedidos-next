// Helpers de data/hora. Toda noção de "hoje" é relativa ao timezone da padaria
// (APP_TIMEZONE), não ao UTC do servidor.

import { formatInTimeZone, toZonedTime } from "date-fns-tz";
import { config } from "@/lib/config";

const TZ = config.timezone;

export function nowInTz(): Date {
  return toZonedTime(new Date(), TZ);
}

export function todayIsoDate(): string {
  return formatInTimeZone(new Date(), TZ, "yyyy-MM-dd");
}

export function currentHour(): number {
  const h = formatInTimeZone(new Date(), TZ, "H");
  return Number.parseInt(h, 10);
}

export function formatBr(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return formatInTimeZone(d, TZ, "dd/MM/yyyy");
}

export function formatHm(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return formatInTimeZone(d, TZ, "HH:mm");
}

export function formatIsoDate(date: Date): string {
  return formatInTimeZone(date, TZ, "yyyy-MM-dd");
}

// Valida YYYY-MM-DD sem converter: evita 2026-02-31 virar março.
export function isValidIsoDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [yy, mm, dd] = s.split("-").map((p) => Number.parseInt(p, 10));
  if (yy === undefined || mm === undefined || dd === undefined) return false;
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return false;
  // Checagem exata do calendário (ano/mês/dia batem após construir Date UTC).
  const d = new Date(Date.UTC(yy, mm - 1, dd));
  return (
    d.getUTCFullYear() === yy &&
    d.getUTCMonth() === mm - 1 &&
    d.getUTCDate() === dd
  );
}
