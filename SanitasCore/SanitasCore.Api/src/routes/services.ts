// SanitasCore.Api\src\routes\services.ts
import { Hono } from "hono";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { db } from "../db/index.js";
import { service } from "../db/schema.js";
import { authMiddleware } from "../middlewares/auth.js";
import type { AppEnv } from "../types.js";

export const servicesRoute = new Hono<AppEnv>();
servicesRoute.use("*", authMiddleware);

const body = z.object({
  name: z.string().trim().min(1, "O nome do serviço é obrigatório").max(255),
  price: z.number().min(0, "Preço inválido"),
  duration: z.number().int().min(30).max(480).default(30),
});

// GET /api/services (só os ativos do usuário logado)
servicesRoute.get("/", async (c) => {
  const user = c.get("user");
  const rows = await db
    .select()
    .from(service)
    .where(and(eq(service.userId, user.id), eq(service.status, true)))
    .orderBy(asc(service.createdAt));
  return c.json(rows);
});

// POST /api/services
servicesRoute.post("/", zValidator("json", body), async (c) => {
  const user = c.get("user");
  const userId = c.get("user").id;
  const data = c.req.valid("json");
  const { name, price, duration } = c.req.valid("json");

  const created = await withUserLock(userId, async (tx) => {
      const count = await tx.$count(service, eq(service.userId, userId));
      if (count >= PLANS[await getPlan(userId, tx)].services) return null;
      const [row] = await tx.insert(service).values({ ...data, price: data.price.toFixed(2), userId }).returning();
      return row;
    });

        return created ? c.json(created, 201) : c.json({ error: "Limite de serviços do seu plano atingido." }, 403);


  const [createdA] = await db
    .insert(service)
    .values({ name, price: price.toFixed(2), duration, userId: user.id })
    .returning();
  return c.json(created, 201);
});

// PUT /api/services/:id (só atualiza se for do usuário logado)
servicesRoute.put("/:id", zValidator("json", body), async (c) => {
  const user = c.get("user");
  const { name, price, duration } = c.req.valid("json");
  const [updated] = await db
    .update(service)
    .set({ name, price: price.toFixed(2), duration, updatedAt: new Date() })
    .where(
      and(
        eq(service.id, c.req.param("id")),
        eq(service.userId, user.id),
        eq(service.status, true)
      )
    )
    .returning();
  if (!updated) return c.json({ error: "Serviço não encontrado" }, 404);
  return c.json(updated);
});

// DELETE /api/services/:id (exclusão lógica: preserva os agendamentos)
servicesRoute.delete("/:id", async (c) => {
  const user = c.get("user");
  const [deleted] = await db
    .update(service)
    .set({ status: false, updatedAt: new Date() })
    .where(
      and(
        eq(service.id, c.req.param("id")),
        eq(service.userId, user.id),
        eq(service.status, true)
      )
    )
    .returning({ id: service.id });
  if (!deleted) return c.json({ error: "Serviço não encontrado" }, 404);
  return c.json({ ok: true });
});