// SanitasCore.Api\src\routes\services.ts
import { Hono } from "hono";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { db } from "../db/index.js";
import { service } from "../db/schema.js";
import { authMiddleware } from "../middlewares/auth.js";
import type { AppEnv } from "../types.js";

export const servicesRoute = new Hono<AppEnv>();
servicesRoute.use("*", authMiddleware);

const body = z.object({
  name: z.string().trim().min(1).max(255),
  price: z.number().min(0),
  duration: z.number().int().min(5).max(480).default(30),
});

// GET /api/services
servicesRoute.get("/", async (c) => {
  const user = c.get("user");
  const rows = await db.select().from(service).where(eq(service.userId, user.id));
  return c.json(rows);
});

// POST /api/services
servicesRoute.post("/", zValidator("json", body), async (c) => {
  const user = c.get("user");
  const { name, price, duration } = c.req.valid("json");
  const [created] = await db
    .insert(service)
    .values({ name, price: price.toFixed(2), duration, userId: user.id })
    .returning();
  return c.json(created, 201);
});

// DELETE /api/services/:id (só apaga se for do usuário logado)
servicesRoute.delete("/:id", async (c) => {
  const user = c.get("user");
  const [deleted] = await db
    .delete(service)
    .where(and(eq(service.id, c.req.param("id")), eq(service.userId, user.id)))
    .returning({ id: service.id });
  if (!deleted) return c.json({ error: "Serviço não encontrado" }, 404);
  return c.json({ ok: true });
});