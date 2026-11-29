import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Config } from "drizzle-kit";

// Localiza o arquivo .env na raiz do projeto.
const envPath = fileURLToPath(
  new URL("../.env", import.meta.url)
);

// Carrega as variáveis de ambiente.
dotenv.config({
  path: envPath,
});

// Verifica se DATABASE_URL foi configurada.
if (!process.env.DATABASE_URL) {
  throw new Error(
    `DATABASE_URL não encontrada. Verifique o arquivo: ${envPath}`
  );
}

// Configuração do Drizzle ORM.
const config = {
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",

  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
} satisfies Config;

export default config;
