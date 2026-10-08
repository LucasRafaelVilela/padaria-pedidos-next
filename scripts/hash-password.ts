// Gera o hash bcrypt para PANEL_PASSWORD_HASH.
// Uso: npx tsx scripts/hash-password.ts "sua-senha"

import bcrypt from "bcryptjs";

async function main(): Promise<void> {
  const senha = process.argv[2];
  if (senha === undefined || senha === "") {
    console.error('Uso: npx tsx scripts/hash-password.ts "sua-senha"');
    process.exit(1);
  }
  const hash = await bcrypt.hash(senha, 10);
  console.log(hash);
}

void main();
