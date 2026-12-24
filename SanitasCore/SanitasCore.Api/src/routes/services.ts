// SanitasCore.Api\src\routes\services.ts
import { Hono } from "hono";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { db } from "../db/index.js";
import { service } from "../db/schema.js";
import { authMiddleware } from "../middlewares/auth.js";
import { getPlan, PLANS } from "../lib/plans.js";
import { withUserLock } from "../lib/limits.js";
import type { AppEnv } from "../types.js";

export const servicesRoute = new Hono<AppEnv>();
servicesRoute.use("*", authMiddleware);

const body = z.object({
  name: z.string().trim().min(1, "O nome do serviço é obrigatório").max(255),
  price: z.number().min(0, "Preço inválido").max(99_999_999, "Preço inválido"),
  duration: z.number().int().min(30, "Duração mínima: 30 min").max(480, "Duração máxima: 480 min").default(30),
});

// Devolve o erro de validação como texto, para o frontend exibir
const validBody = zValidator("json", body, (result, c) => {
  if (!result.success) return c.json({ error: result.error.issues[0]?.message ?? "Dados inválidos" }, 400);
});

const validId = zValidator("param", z.object({ id: z.uuid() }), (result, c) => {
  if (!result.success) return c.json({ error: "Serviço não encontrado" }, 404);
});

// Serviço ativo que pertence ao usuário logado
const ownActive = (id: string, userId: string) =>
  and(eq(service.id, id), eq(service.userId, userId), eq(service.status, true));

// GET /api/services (só os ativos do usuário logado)
servicesRoute.get("/", async (c) => {
  const rows = await db
    .select()
    .from(service)
    .where(and(eq(service.userId, c.get("user").id), eq(service.status, true)))
    .orderBy(asc(service.createdAt));
  return c.json(rows);
});

// POST /api/services (respeita o limite do plano)
servicesRoute.post("/", validBody, async (c) => {
  const userId = c.get("user").id;
  const { name, price, duration } = c.req.valid("json");

  const created = await withUserLock(userId, async (tx) => {
    // Serviços removidos (status = false) não contam no limite
    const count = await tx.$count(service, and(eq(service.userId, userId), eq(service.status, true)));
    if (count >= PLANS[await getPlan(userId, tx)].services) return null;

    const [row] = await tx
      .insert(service)
      .values({ name, price: price.toFixed(2), duration, userId })
      .returning();
    return row;
  });

  if (!created) return c.json({ error: "Limite de serviços do seu plano atingido." }, 403);
  return c.json(created, 201);
});

// PUT /api/services/:id (só atualiza se for do usuário logado)
servicesRoute.put("/:id", validId, validBody, async (c) => {
  const { name, price, duration } = c.req.valid("json");
  const [updated] = await db
    .update(service)
    .set({ name, price: price.toFixed(2), duration, updatedAt: new Date() })
    .where(ownActive(c.req.valid("param").id, c.get("user").id))
    .returning();
  if (!updated) return c.json({ error: "Serviço não encontrado" }, 404);
  return c.json(updated);
});

// DELETE /api/services/:id (exclusão lógica: preserva os agendamentos)
servicesRoute.delete("/:id", validId, async (c) => {
  const [deleted] = await db
    .update(service)
    .set({ status: false, updatedAt: new Date() })
    .where(ownActive(c.req.valid("param").id, c.get("user").id))
    .returning({ id: service.id });
  if (!deleted) return c.json({ error: "Serviço não encontrado" }, 404);
  return c.json({ ok: true });
});