// Formatação e sanitização de telefone (porta de Customer::getFormattedPhoneAttribute).

export function digitsOnly(input: string): string {
  return input.replace(/\D/g, "");
}

export function formatBrPhone(raw: string): string {
  const d = digitsOnly(raw);
  if (d.length === 13) {
    return `+${d.slice(0, 2)} (${d.slice(2, 4)}) ${d.slice(4, 9)}-${d.slice(9)}`;
  }
  return raw;
}
