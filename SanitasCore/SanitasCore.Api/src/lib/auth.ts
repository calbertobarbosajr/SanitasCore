// SanitasCore.Api\src\lib\auth.ts
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { APIError } from "better-auth/api";
// Importando o schema// Importando o schema
import { user, session, account, verification, subscription } from "../db/schema.js";


// Configuração de Ambiente
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, "../../../.env");

dotenv.config({ path: envPath });

if (!process.env.DATABASE_URL) {
  throw new Error(`❌ DATABASE_URL não encontrada em: ${envPath}`);
}

// Conexão com o Banco de Dados (Apenas UMA instância do Pool)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.connect()
  .then(client => {
    console.log("✅ Conectado ao PostgreSQL com sucesso!");
    client.release();
  })
  .catch(err => {
    console.error("❌ Erro ao conectar no PostgreSQL:", err.message);
  });

const db = drizzle(pool);

// Constantes de Validação
const ACCOUNT_TYPES = ["PROFISSIONAL", "CLINICA"] as const;

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3001",
  secret: process.env.BETTER_AUTH_SECRET ?? "fallback-secret-nao-use-em-producao", // Fallback seguro para dev local
  
  // ✅ Origens confiáveis atualizadas
  trustedOrigins: [
    process.env.FRONTEND_URL ?? "http://localhost:5173",
    "http://localhost:3001" 
  ],

  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user, session, account, verification },
  }),

  emailAndPassword: { 
    enabled: true, 
    minPasswordLength: 6 
  },


    user: {
    additionalFields: {
      address: { type: "string", required: false, input: true },
      phone: { type: "string", required: false, input: true },
      
      // ✅ MUDE DE 'input: false' PARA 'input: true'
      status: { type: "boolean", required: false, input: true }, 
      
      timeZone: { type: "string", required: false, input: true },
      stripeCustomerId: { type: "string", required: false, input: false }, // Este pode continuar false (segurança)
      accountType: { type: "string", required: true, input: true },
      specialty: { type: "string", required: false, input: true },
      
      // ✅ GARANTA QUE 'times' TAMBÉM ESTEJA COMO input: true
      times: { type: "string[]", required: false, input: true }, 
    },
  },

  databaseHooks: {
    user: {
      create: {
        before: async (newUser) => {
          const type = (newUser as { accountType?: string }).accountType;

          if (!type || !ACCOUNT_TYPES.includes(type as (typeof ACCOUNT_TYPES)[number])) {
            throw new APIError("BAD_REQUEST", {
              message: "Tipo de conta inválido. Use PROFISSIONAL ou CLINICA.",
            });
          }

          return { data: newUser };
        },

        after: async (newUser) => {
          await db.insert(subscription)
            .values({ userId: newUser.id, plan: "ESSENCIAL", status: "active", priceId: "free" })
            .onConflictDoNothing();
        },
      },
    },
  },
});